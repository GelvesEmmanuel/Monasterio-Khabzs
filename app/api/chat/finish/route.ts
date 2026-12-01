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

  const session = await prisma.sessions.findUnique({ where: { id: sessionId } });

  if (!session) {
    return jsonError("sesion no encontrada", 404);
  }

  try {
    const { recommendation, scores, decisionDetails, resolvedPlan } = await buildSessionRecommendation(sessionId);

    const aiFeedback = await generateAifeedback({
      userName: session.user_name,
      categoryName: recommendation.categories.name,
      planTitle: recommendation.spiritual_plans.title,
      planDescription: recommendation.spiritual_plans.description ?? undefined,
      secondaryPlanTitle: resolvedPlan.secondaryPlan?.title,
      decision: decisionDetails,
      scores,
      questionAttribution: scores[0].questionAttribution,
    });

    const updated = await prisma.recommendations.update({
      where: { id: recommendation.id },
      data: { ai_feedback: aiFeedback },
      include: {
        categories: { select: { id: true, name: true } },
        spiritual_plans: { select: { id: true, title: true, description: true, pdf_url: true } },
      },
    });

    await prisma.sessions.update({
      where: { id: sessionId },
      data: { status: "COMPLETED" },
    });

    return NextResponse.json({
      ok: true,
      recommendationId: updated.id,
      code: updated.code,
      category: updated.categories,
      plan: updated.spiritual_plans,
      secondaryPlan: resolvedPlan.secondaryPlan,
      decisionDetails,
      scores,
      aiFeedback: updated.ai_feedback,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No fue posible generar recomendacion";
    return jsonError(message, 400);
  }
}
