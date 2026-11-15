import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { jsonError, readJsonBody } from "@/lib/api-kit";
import { buildSessionRecommendation } from "@/domain/services/recommendation-service";
import { generateAifeedback } from "@/features/ai/generate-message";

type FinishPayload = {
  sessionId: string;
};

export async function POST(request: Request) {
  const body = await readJsonBody<FinishPayload>(request);
  const sessionId = typeof body?.sessionId === "string" ? body.sessionId.trim() : "";

  if (!sessionId) {
    return jsonError("sessionId es obligatorio", 400);
  }

  const session = await prisma.session.findUnique({ where: { id: sessionId } });

  if (!session) {
    return jsonError("sesion no encontrada", 404);
  }

  try {
    const { recommendation, scores, decisionDetails, resolvedPlan } = await buildSessionRecommendation(sessionId);

    const aiFeedback = await generateAifeedback({
      userName: session.userName,
      categoryName: recommendation.category.name,
      planTitle: recommendation.spiritualPlan.title,
      planDescription: recommendation.spiritualPlan.description ?? undefined,
      secondaryPlanTitle: resolvedPlan.secondaryPlan?.title,
      decision: decisionDetails,
      scores,
      questionAttribution: scores[0].questionAttribution,
    });

    const updated = await prisma.recommendation.update({
      where: { id: recommendation.id },
      data: { aiFeedback },
      include: {
        category: { select: { id: true, name: true } },
        spiritualPlan: { select: { id: true, title: true, description: true, pdfUrl: true } },
      },
    });

    await prisma.session.update({
      where: { id: sessionId },
      data: { status: "COMPLETED" },
    });

    return NextResponse.json({
      ok: true,
      recommendationId: updated.id,
      code: updated.code,
      category: updated.category,
      plan: updated.spiritualPlan,
      secondaryPlan: resolvedPlan.secondaryPlan,
      decisionDetails,
      scores,
      aiFeedback: updated.aiFeedback,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No fue posible generar recomendacion";
    return jsonError(message, 400);
  }
}
