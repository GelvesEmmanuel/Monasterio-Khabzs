import { prisma } from "@/infrastructure/db/prisma/client";
import type { Prisma } from "@prisma/client";
import { calculateScores, type ResponseOptionWithDetails } from "@/features/recommendation/score-calculator";
import { resolveRecommendationDecision } from "@/features/recommendation/tiebreaker";
import { selectPlanByDecision } from "@/features/recommendation/plan-selector";
import { generateRecommendationCode } from "@/features/recommendation/code-generator";
import type { StoredRecommendationScores } from "@/features/recommendation/types";

export async function buildSessionRecommendation(sessionId: string) {
  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session) {
    throw new Error("Sesión no encontrada");
  }
  const rawResponses = await prisma.userResponse.findMany({
    where: { sessionId },
    include: {
      option: {
        include: {
          question: {
            select: {
              id: true,
              order: true,
              text: true,
              categoryId: true,
              weight: true,
              category: {
                select: { id: true, name: true },
              },
            },
          },
        },
      },
    },
  });

  const questionCount = await prisma.question.count();
  const answeredQuestionIds = new Set(rawResponses.map(({ option }) => option.questionId));
  if (questionCount === 0) {
    throw new Error("No hay preguntas disponibles para generar una recomendación.");
  }
  if (rawResponses.length === 0) {
    throw new Error("Responde al menos una pregunta para generar una recomendación.");
  }
  if (answeredQuestionIds.size !== rawResponses.length) {
    throw new Error("La sesión contiene más de una respuesta para la misma pregunta.");
  }

  const formattedResponses: ResponseOptionWithDetails[] = rawResponses.map(({ option }) => ({
    option: {
      id: option.id,
      questionId: option.question.id,
      questionOrder: option.question.order,
      questionText: option.question.text,
      categoryId: option.question.categoryId,
      weight: option.question.weight,
      ordinalValue: option.ordinalValue,
      category: option.question.category,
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

  const existingRecommendation = await prisma.recommendation.findUnique({ where: { sessionId } });
  const code = existingRecommendation?.code ?? (await generateRecommendationCode());

  const recommendation = await prisma.recommendation.upsert({
    where: { sessionId },
    update: {
      categoryId: resolvedPlan.primaryPlan.categoryId ?? decisionDetails.primaryCategoryId,
      spiritualPlanId: resolvedPlan.primaryPlan.id,
      scoresJson,
      aiFeedback: "Pendiente de IA",
    },
    create: {
      code,
      sessionId,
      categoryId: resolvedPlan.primaryPlan.categoryId ?? decisionDetails.primaryCategoryId,
      spiritualPlanId: resolvedPlan.primaryPlan.id,
      scoresJson,
      aiFeedback: "Pendiente de IA",
    },
    include: {
      category: { select: { id: true, name: true } },
      spiritualPlan: { select: { id: true, title: true, description: true, pdfUrl: true } },
    },
  });

  return {
    recommendation,
    decisionDetails,
    resolvedPlan,
    scores,
  };
}
