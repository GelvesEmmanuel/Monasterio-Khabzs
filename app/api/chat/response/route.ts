import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { jsonError, readJsonBody } from "@/lib/api-kit";

type ResponsePayload = {
  sessionId: string;
  optionId: number;
};

export async function POST(request: Request) {
  const body = await readJsonBody<ResponsePayload>(request);
  const sessionId = typeof body?.sessionId === "string" ? body.sessionId.trim() : "";
  const optionId = Number(body?.optionId);

  if (!sessionId || !Number.isInteger(optionId) || optionId <= 0) {
    return jsonError("sessionId y optionId son obligatorios", 400);
  }

  const [session, option] = await Promise.all([
    prisma.session.findUnique({ where: { id: sessionId } }),
    prisma.answerOption.findUnique({
      where: { id: optionId },
      include: {
        question: {
          select: {
            id: true,
          },
        },
      },
    }),
  ]);

  if (!session) {
    return jsonError("sesion no encontrada", 404);
  }

  if (session.status === "COMPLETED") {
    return jsonError("la sesion ya fue completada", 409);
  }

  if (!option) {
    return jsonError("opcion no encontrada", 404);
  }

  const duplicatedResponse = await prisma.userResponse.findFirst({
    where: {
      sessionId,
      option: {
        questionId: option.question.id,
      },
    },
  });

  if (duplicatedResponse) {
    return jsonError("esta pregunta ya fue respondida en la sesion", 409);
  }

  const userResponse = await prisma.userResponse.create({
    data: {
      sessionId,
      optionId,
    },
  });

  if (session.status === "STARTED") {
    await prisma.session.update({
      where: { id: sessionId },
      data: { status: "IN_PROGRESS" },
    });
  }

  return NextResponse.json({
    ok: true,
    responseId: userResponse.id,
    questionId: option.question.id,
  });
}
