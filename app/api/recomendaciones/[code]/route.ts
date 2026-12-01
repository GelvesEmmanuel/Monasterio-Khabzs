import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { jsonError } from "@/lib/api-kit";

type RecommendationRouteContext = {
  params: Promise<{ code: string }>;
};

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
      createdAt: true,
      category: {
        select: { id: true, name: true },
      },
      spiritualPlan: {
        select: { id: true, title: true, description: true, pdfUrl: true },
      },
      scoresJson: true,
      aiFeedback: true,
    },
  });

  if (!recommendation) {
    return jsonError("No encontramos una recomendación con ese código", 404);
  }

  return NextResponse.json(recommendation);
}
