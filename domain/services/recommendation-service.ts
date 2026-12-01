import { prisma } from "@/infrastructure/db/prisma/client";
import type { Prisma } from "@prisma/client";
import { calculateScores, type ResponseOptionWithDetails } from "@/features/recommendation/score-calculator";
import { resolveRecommendationDecision } from "@/features/recommendation/tiebreaker";
import { selectPlanByDecision } from "@/features/recommendation/plan-selector";
import { generateRecommendationCode } from "@/features/recommendation/code-generator";
import type { StoredRecommendationScores } from "@/features/recommendation/types";
import { randomUUID } from "crypto";

export async function buildSessionRecommendation(sessionId: string) {
  const session = await prisma.sessions.findUnique({ where: { id: sessionId } });
  if (!session) {
    throw new Error("Sesión no encontrada");
  }
  const rawResponses = await prisma.user_responses.findMany({
    where: { session_id: sessionId },
    include: {
      options: {
        include: {
          questions: {
            select: {
              id: true,
              order: true,
              text: true,
              category_id: true,
              weight: true,
              categories: {
                select: { id: true, name: true },
              },
            },
          },
        },
      },
    },
  });

  const questionCount = await prisma.questions.count();
  const answeredQuestionIds = new Set(rawResponses.map(({ options }) => options.question_id));
  if (questionCount === 0) {
    throw new Error("No hay preguntas disponibles para generar una recomendación.");
  }
  if (rawResponses.length === 0) {
    throw new Error("Responde al menos una pregunta para generar una recomendación.");
  }
  if (answeredQuestionIds.size !== rawResponses.length) {
    throw new Error("La sesión contiene más de una respuesta para la misma pregunta.");
  }

  const formattedResponses: ResponseOptionWithDetails[] = rawResponses.map(({ options }) => ({
    option: {
      id: options.id,
      questionId: options.questions.id,
      questionOrder: options.questions.order,
      questionText: options.questions.text,
      categoryId: options.questions.category_id,
      weight: options.questions.weight,
      ordinalValue: options.ordinal_value,
      category: options.questions.categories,
    },
  }));

  const scores = calculateScores(formattedResponses);
  const decisionDetails = resolveRecommendationDecision(scores);
  const resolvedPlan = await selectPlanByDecision(decisionDetails);
  const top1 = scores[0];
  const top2 = scores[1] ?? null;
  const deltaI = top2
    ? Number((top1.normalizedIndex - top2.normalizedIndex).toFixed(2))
    : null;
  const scoresJson = {
    decision_type: decisionDetails.type,
    message: decisionDetails.message,
    confidence: decisionDetails.confidence,
    metrics: {
      top_1: {
        category_id: top1.categoryId,
        category_name: top1.categoryName,
        normalized_index: top1.normalizedIndex,
      },
      top_2: top2
        ? {
            category_id: top2.categoryId,
            category_name: top2.categoryName,
            normalized_index: top2.normalizedIndex,
          }
        : null,
      delta_i_percentage_points: deltaI,
      sigma_squared: top1.variance,
    },
    secondary_plan: resolvedPlan.secondaryPlan
      ? {
          id: resolvedPlan.secondaryPlan.id,
          title: resolvedPlan.secondaryPlan.title,
          description: resolvedPlan.secondaryPlan.description,
          pdf_url: resolvedPlan.secondaryPlan.pdfUrl,
          category_id: resolvedPlan.secondaryPlan.categoryId ?? decisionDetails.primaryCategoryId,
        }
      : null,
    question_attribution: top1.questionAttribution,
    scores_por_categoria: scores.map((score) => ({
      category_id: score.categoryId,
      category_name: score.categoryName,
      raw_score: score.rawScore,
      normalized_index: score.normalizedIndex,
      variance: score.variance,
      adjusted_values: score.adjustedValues,
    })),
  } satisfies StoredRecommendationScores & Prisma.InputJsonObject;

  const existingRecommendation = await prisma.recommendations.findUnique({ where: { session_id: sessionId } });
  const code = existingRecommendation?.code ?? (await generateRecommendationCode());

  const recommendation = await prisma.recommendations.upsert({
    where: { session_id: sessionId },
    update: {
      category_id: resolvedPlan.primaryPlan.categoryId ?? decisionDetails.primaryCategoryId,
      spiritual_plan_id: resolvedPlan.primaryPlan.id,
      scores_json: scoresJson,
      ai_feedback: "Pendiente de IA",
    },
    create: {
      id: randomUUID(),
      code,
      session_id: sessionId,
      category_id: resolvedPlan.primaryPlan.categoryId ?? decisionDetails.primaryCategoryId,
      spiritual_plan_id: resolvedPlan.primaryPlan.id,
      scores_json: scoresJson,
      ai_feedback: "Pendiente de IA",
    },
    include: {
      categories: { select: { id: true, name: true } },
      spiritual_plans: { select: { id: true, title: true, description: true, pdf_url: true } },
    },
  });

  return {
    recommendation,
    decisionDetails,
    resolvedPlan,
    scores,
  };
}
