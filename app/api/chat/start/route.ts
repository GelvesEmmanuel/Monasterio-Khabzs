import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { jsonError, readJsonBody } from "@/lib/api-kit";

type StartPayload = {
  userName: string;
};

export async function POST(request: Request) {
  const body = await readJsonBody<StartPayload>(request);
  const userName = typeof body?.userName === "string" ? body.userName.trim() : "";

  if (!userName) {
    return jsonError("userName es obligatorio", 400);
  }

  const session = await prisma.session.create({
    data: {
      userName,
      status: "STARTED",
    },
  });

  return NextResponse.json(
    {
      sessionId: session.id,
      userName: session.userName,
      status: session.status,
    },
    { status: 201 },
  );
}
