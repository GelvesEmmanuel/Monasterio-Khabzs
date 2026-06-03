import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { jsonError, readJsonBody } from "@/lib/api-kit";
import type { QuestionPayload } from "@/types/question";
import { getQuestionsByOrder } from "@/domain/services/question-service";

export async function GET() {
  const questions = await getQuestionsByOrder();
  return NextResponse.json(questions);
}

export async function POST(request: Request) {
  const body = await readJsonBody<QuestionPayload>(request);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const order = Number(body?.order);

  if (!text || !Number.isInteger(order) || order <= 0) {
    return jsonError("text y order son obligatorios", 400);
  }

  const question = await prisma.question.create({
    data: {
      text,
      order,
    },
  });

  return NextResponse.json(question, { status: 201 });
}
