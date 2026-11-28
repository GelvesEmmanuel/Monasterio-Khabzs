import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { jsonError, readJsonBody } from "@/lib/api-kit";

type FeedbackPayload = {
  sessionId: string;
  recommendationId: string;
  alignmentChoice: "VERY_ALIGNED" | "SOMEWHAT_ALIGNED" | "LOW_ALIGNMENT" | "NOT_ALIGNED";
  alignmentScore: number;
};

const alignmentScores = {
  VERY_ALIGNED: 4,
  SOMEWHAT_ALIGNED: 3,
  LOW_ALIGNMENT: 2,
  NOT_ALIGNED: 1,
} as const;

export async function POST(request: Request) {
  const body = await readJsonBody<FeedbackPayload>(request);
  const sessionId = typeof body?.sessionId === "string" ? body.sessionId.trim() : "";
  const recommendationId =
    typeof body?.recommendationId === "string" ? body.recommendationId.trim() : "";

  if (!sessionId || !recommendationId) {
    return jsonError("sessionId y recommendationId son obligatorios", 400);
  }

  const alignmentChoice = body?.alignmentChoice;
  if (!alignmentChoice || !(alignmentChoice in alignmentScores)) {
    return jsonError("alignmentChoice no es valido", 400);
  }

  try {
    const recommendation = await prisma.recommendation.findFirst({
      where: { id: recommendationId, sessionId },
      select: { id: true },
    });

    if (!recommendation) {
      return jsonError("recomendacion no encontrada para esta sesion", 404);
    }

    const score =
      typeof body?.alignmentScore === "number"
        ? body.alignmentScore
        : alignmentScores[alignmentChoice];
    const validatedScore = alignmentScores[alignmentChoice] === score
      ? score
      : alignmentScores[alignmentChoice];

    const feedback = await prisma.recommendationFeedback.upsert({
      where: { sessionId },
      update: {
        recommendationId,
        alignmentChoice,
        alignmentScore: validatedScore,
      },
      create: {
        recommendationId,
        sessionId,
        alignmentChoice,
        alignmentScore: validatedScore,
      },
      select: {
        id: true,
        alignmentChoice: true,
        alignmentScore: true,
      },
    });

    return NextResponse.json({ ok: true, feedback });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No fue posible guardar el feedback";
    return jsonError(message, 500);
  }
}
