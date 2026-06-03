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

  const question = await prisma.question.findUnique({
    where: { id },
    include: {
      options: {
        orderBy: [{ id: "desc" }],
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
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

  if (!text || !Number.isInteger(order) || order <= 0) {
    return jsonError("text y order son obligatorios", 400);
  }

  const existingQuestion = await prisma.question.findUnique({ where: { id } });

  if (!existingQuestion) {
    return jsonError("pregunta no encontrada", 404);
  }

  const question = await prisma.question.update({
    where: { id },
    data: {
      text,
      order,
    },
  });

  return NextResponse.json(question);
}

export async function DELETE(_: Request, context: IdRouteContext) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);

  if (!id) {
    return jsonError("id invalido", 400);
  }

  const existing = await prisma.question.findUnique({ where: { id } });

  if (!existing) {
    return jsonError("pregunta no encontrada", 404);
  }

  await prisma.question.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
