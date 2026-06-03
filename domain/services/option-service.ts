// he creado este servicio porque necesito obtener las opciones de cada pregunta tanto en el panel administrador tanto como en el chat

import { prisma } from "@/infrastructure/db/prisma/client";
import { jsonError, parsePositiveInt } from "@/lib/api-kit";


export async function getOptionsByFilter(request: Request) {
    const { searchParams } = new URL(request.url);
    const questionIdParam = searchParams.get("questionId");
    const categoryIdParam = searchParams.get("categoryId");
    const questionId = questionIdParam ? parsePositiveInt(questionIdParam) : null;
    const categoryId = categoryIdParam ? parsePositiveInt(categoryIdParam) : null;
    if (questionIdParam && !questionId) {
    return jsonError("questionId invalido", 400);
  }

  if (categoryIdParam && !categoryId) {
    return jsonError("categoryId invalido", 400);
  }

  const where = {
    ...(questionId ? { questionId } : {}),
    ...(categoryId ? { categoryId } : {}),
  };

    return prisma.answerOption.findMany({
         where,
    orderBy: [{ id: "desc" }],
    include: {
      question: {
        select: {
          id: true,
          text: true,
        },
      },
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}