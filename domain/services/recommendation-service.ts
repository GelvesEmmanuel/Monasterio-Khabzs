import { prisma } from "@/infrastructure/db/prisma/client";
import { calculateScores } from "@/features/recommendation/score-calculator";
import { resolveWinner } from "@/features/recommendation/tiebreaker";
import { selectPlan } from "@/features/recommendation/plan-selector";
import { generateRecommendationCode } from "@/features/recommendation/code-generator";

type ScoreMap = Record<string, number>;

export async function buildSessionRecommendation(sessionId: string) {
  const responses = await prisma.userResponse.findMany({
    where: { sessionId },
    include: {
      option: {
        include: {
          category: {
            select: { id: true, name: true },
          },
        },
      },
    },
  });

  if (responses.length === 0) {
    throw new Error("La sesion no tiene respuestas");
  }

  const scores = calculateScores(responses);
  const winner = resolveWinner(scores);
  const selectedPlan = await selectPlan(winner.categoryId);

  const scoresJson: ScoreMap = scores.reduce<ScoreMap>((acc, item) => {
    acc[item.categoryName] = item.score;
    return acc;
  }, {});

  const existing = await prisma.recommendation.findUnique({ where: { sessionId } });
  const code = existing?.code ?? await generateRecommendationCode();

  const recommendation = await prisma.recommendation.upsert({
    where: { sessionId },
    update: {
      categoryId: winner.categoryId,
      spiritualPlanId: selectedPlan.id,
      scoresJson,
      aiFeedback: "Pendiente de IA",
    },
    create: {
      code,
      sessionId,
      categoryId: winner.categoryId,
      spiritualPlanId: selectedPlan.id,
      scoresJson,
      aiFeedback: "Pendiente de IA",
    },
    include: {
      category: { select: { id: true, name: true } },
      spiritualPlan: { select: { id: true, title: true, description: true, pdfUrl: true } },
    },
  });

  return { recommendation, scores: scoresJson };
}
