import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { jsonError, readJsonBody } from "@/lib/api-kit";
import type { QuestionPayload } from "@/types/question";
import { getQuestionsByOrder } from "@/domain/services/question-service";

export async function GET() {
  const questions = await getQuestionsByOrder();
  const mappedQuestions = questions.map((question) => ({
    ...question,
    categoryId: question.category_id,
    category: question.categories,
    options: question.options.map((option) => ({
      ...option,
      questionId: option.question_id,
      ordinalValue: option.ordinal_value,
    })),
  }));

  return NextResponse.json(mappedQuestions);
}

export async function POST(request: Request) {
  const body = await readJsonBody<QuestionPayload>(request);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const order = Number(body?.order);
  const categoryId = Number(body?.categoryId);
  const weight = Number(body?.weight);

  if (
    !text ||
    !Number.isInteger(order) ||
    order <= 0 ||
    !Number.isInteger(categoryId) ||
    categoryId <= 0 ||
    !Number.isInteger(weight) ||
    weight < 1 ||
    weight > 5
  ) {
    return jsonError("text, order, categoryId y weight entre 1.0 y 5.0 son obligatorios", 400);
  }

  const category = await prisma.categories.findUnique({ where: { id: categoryId } });
  if (!category) {
    return jsonError("categoria no encontrada", 404);
  }

  const question = await prisma.questions.create({
    data: {
      text,
      order,
      category_id: categoryId,
      weight,
    },
    include: { categories: { select: { id: true, name: true } } },
  });

  return NextResponse.json(question, { status: 201 });
}
