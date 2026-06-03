import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { jsonError, readJsonBody } from "@/lib/api-kit";
import type { OptionPayload } from "@/types/option";
import { getOptionsByFilter } from "@/domain/services/option-service";



export async function GET(request: Request) {
  
  
  const options = await getOptionsByFilter(request);

  return NextResponse.json(options);
}

export async function POST(request: Request) {
  const body = await readJsonBody<OptionPayload>(request);

  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const questionId = Number(body?.questionId);
  const categoryId = Number(body?.categoryId);
  const weight = Number(body?.weight);

  if (!text || !Number.isInteger(questionId) || questionId <= 0 || !Number.isInteger(categoryId) || categoryId <= 0 || Number.isNaN(weight)) {
    return jsonError("text, questionId, categoryId y weight son obligatorios", 400);
  }

  const [question, category] = await Promise.all([
    prisma.question.findUnique({
      where: {
        id: questionId,
      },
    }),
    prisma.category.findUnique({
      where: {
        id: categoryId,
      },
    }),
  ]);

  if (!question) {
    return jsonError("pregunta no encontrada", 404);
  }

  if (!category) {
    return jsonError("categoria no encontrada", 404);
  }

  const option = await prisma.answerOption.create({
    data: {
      text,
      questionId,
      categoryId,
      weight,
    },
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

  return NextResponse.json(option, { status: 201 });
}
