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
    prisma.sessions.findUnique({ where: { id: sessionId } }),
    prisma.options.findUnique({
      where: { id: optionId },
      include: {
        questions: {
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

  const duplicatedResponse = await prisma.user_responses.findFirst({
    where: {
      session_id: sessionId,
      options: {
        questions: {
          id: option.questions.id,
        },
      },
    },
  });

  if (duplicatedResponse) {
    return jsonError("esta pregunta ya fue respondida en la sesion", 409);
  }

  const userResponse = await prisma.user_responses.create({
    data: {
      session_id: sessionId,
      option_id: optionId,
    },
  });

  if (session.status === "STARTED") {
    await prisma.sessions.update({
      where: { id: sessionId },
      data: { status: "IN_PROGRESS" },
    });
  }

  return NextResponse.json({
    ok: true,
    responseId: userResponse.id,
    questionId: option.questions.id,
  });
}
