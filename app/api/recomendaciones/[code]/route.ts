import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { jsonError } from "@/lib/api-kit";

type RecommendationRouteContext = {
  params: Promise<{ code: string }>;
};

function parseScoresJson(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  if (typeof raw === "object") {
    return raw as Record<string, unknown>;
  }
  return null;
}

export async function GET(_: Request, context: RecommendationRouteContext) {
  const { code: rawCode } = await context.params;
  const code = rawCode.trim().toUpperCase();

  if (!/^REC-[A-Z0-9]{6}$/.test(code)) {
    return jsonError("El código de recomendación no es válido", 400);
  }

  const recommendation = await prisma.recommendations.findUnique({
    where: { code },
    select: {
      code: true,
      created_at: true,
      categories: {
        select: { id: true, name: true },
      },
      spiritual_plans: {
        select: { id: true, title: true, description: true, pdf_url: true },
      },
      scores_json: true,
      ai_feedback: true,
    },
  });

  if (!recommendation) {
    return jsonError("No encontramos una recomendación con ese código", 404);
  }

  return NextResponse.json({
    code: recommendation.code,
    createdAt: recommendation.created_at,
    category: recommendation.categories ?? null,
    spiritualPlan: recommendation.spiritual_plans
      ? {
          id: recommendation.spiritual_plans.id,
          title: recommendation.spiritual_plans.title,
          description: recommendation.spiritual_plans.description,
          pdfUrl: recommendation.spiritual_plans.pdf_url,
        }
      : null,
    scoresJson: parseScoresJson(recommendation.scores_json),
    aiFeedback: recommendation.ai_feedback,
  });
}