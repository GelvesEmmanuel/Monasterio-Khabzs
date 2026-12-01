import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { jsonError, readJsonBody, parsePositiveInt } from "@/lib/api-kit";
import type { OptionPayload } from "@/types/option";


export async function GET(request: Request) {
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
    ...(questionId ? { question_id: questionId } : {}),
    ...(categoryId ? { questions: { category_id: categoryId } } : {}),
  };

  const options = await prisma.options.findMany({
    where,
    orderBy: [{ id: "desc" }],
    include: {
      questions: {
        include: {
          categories: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  return NextResponse.json(options);
}


export async function POST(request: Request) {
  const body = await readJsonBody<OptionPayload>(request);

  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const questionId = Number(body?.questionId);
  const ordinalValue = Number(body?.ordinalValue);

  if (
    !text ||
    !Number.isInteger(questionId) ||
    questionId <= 0 ||
    !Number.isInteger(ordinalValue) ||
    ordinalValue < 1 ||
    ordinalValue > 5
  ) {
    return jsonError("text, questionId y ordinalValue entre 1 y 5 son obligatorios", 400);
  }

  const question = await prisma.questions.findUnique({ where: { id: questionId } });

  if (!question) {
    return jsonError("pregunta no encontrada", 404);
  }

  const option = await prisma.options.create({
    data: {
      text,
      question_id: questionId,
      ordinal_value: ordinalValue,
    },
    include: {
      questions: {
        include: {
          categories: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  return NextResponse.json(option, { status: 201 });
}