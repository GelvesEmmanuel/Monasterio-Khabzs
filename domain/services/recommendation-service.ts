import { prisma } from "@/infrastructure/db/prisma/client";
import type { Prisma } from "@prisma/client";
import { calculateScores, type ResponseOptionWithDetails } from "@/features/recommendation/score-calculator";
import { resolveRecommendationDecision } from "@/features/recommendation/tiebreaker";
import { selectPlanByDecision } from "@/features/recommendation/plan-selector";
import { generateRecommendationCode } from "@/features/recommendation/code-generator";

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
            include: {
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
  if (
    questionCount === 0 ||
    rawResponses.length !== questionCount ||
    answeredQuestionIds.size !== questionCount
  ) {
    throw new Error("La sesión debe tener exactamente una respuesta para cada pregunta.");
  }

  const formattedResponses: ResponseOptionWithDetails[] = rawResponses.map(({ option }) => ({
    option: {
      id: option.id,
      categoryId: option.question.categoryId,
      weight: option.question.weight,
      ordinalValue: option.ordinalValue,
      category: option.question.category,
    },
  }));

  const scores = calculateScores(formattedResponses);
  const decisionDetails = resolveRecommendationDecision(scores);
  const resolvedPlan = await selectPlanByDecision(decisionDetails);

  const scoresJson = {
    decision_type: decisionDetails.type,
    message: decisionDetails.message,
    confidence: decisionDetails.confidence,
    secondary_plan: resolvedPlan.secondaryPlan
      ? {
          id: resolvedPlan.secondaryPlan.id,
          title: resolvedPlan.secondaryPlan.title,
          description: resolvedPlan.secondaryPlan.description,
          pdf_url: resolvedPlan.secondaryPlan.pdfUrl,
          category_id: resolvedPlan.secondaryPlan.categoryId,
        }
      : null,
    scores_por_categoria: scores.map((score) => ({
      category_id: score.categoryId,
      category_name: score.categoryName,
      raw_score: score.rawScore,
      normalized_index: score.normalizedIndex,
      variance: score.variance,
      adjusted_values: score.adjustedValues,
    })),
  } satisfies Prisma.InputJsonObject;

  const existingRecommendation = await prisma.recommendation.findUnique({ where: { sessionId } });
  const code = existingRecommendation?.code ?? (await generateRecommendationCode());

  const recommendation = await prisma.recommendation.upsert({
    where: { sessionId },
    update: {
      categoryId: resolvedPlan.primaryPlan.categoryId,
      spiritualPlanId: resolvedPlan.primaryPlan.id,
      scoresJson,
      aiFeedback: "Pendiente de IA",
    },
    create: {
      code,
      sessionId,
      categoryId: resolvedPlan.primaryPlan.categoryId,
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
