import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { IdRouteContext, jsonError, parsePositiveInt, readJsonBody } from "@/lib/api-kit";
import type { QuestionPayload } from "@/types/question";

export async function GET(_: Request, context: IdRouteContext) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);

  if (!id) {
    return jsonError("id invalido", 400);
  }

  const question = await prisma.questions.findUnique({
    where: { id },
    include: {
      categories: {
        select: {
          id: true,
          name: true,
        },
      },
      options: { orderBy: [{ id: "desc" }] },
    },
  });

  if (!question) {
    return jsonError("pregunta no encontrada", 404);
  }

  return NextResponse.json(question);
}

export async function PUT(request: Request, context: IdRouteContext) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);

  if (!id) {
    return jsonError("id invalido", 400);
  }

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

  const [existingQuestion, category] = await Promise.all([
    prisma.questions.findUnique({ where: { id } }),
    prisma.categories.findUnique({ where: { id: categoryId } }),
  ]);

  if (!existingQuestion) {
    return jsonError("pregunta no encontrada", 404);
  }
  if (!category) {
    return jsonError("categoria no encontrada", 404);
  }

  const question = await prisma.questions.update({
    where: { id },
    data: {
      text,
      order,
      category_id: categoryId,
      weight,
    },
    include: { categories: { select: { id: true, name: true } } },
  });

  return NextResponse.json(question);
}

export async function DELETE(_: Request, context: IdRouteContext) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);

  if (!id) {
    return jsonError("id invalido", 400);
  }

  const existing = await prisma.questions.findUnique({ where: { id } });

  if (!existing) {
    return jsonError("pregunta no encontrada", 404);
  }

  await prisma.questions.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
