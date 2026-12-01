import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { ADMIN_AUTH_COOKIE, signAdminToken } from "@/lib/admin-auth";
import { jsonError, readJsonBody } from "@/lib/api-kit";

type LoginPayload = {
  username: string;
  password: string;
};

export async function POST(request: Request) {
  const body = await readJsonBody<LoginPayload>(request);
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!username || !password) {
    return jsonError("username y password son obligatorios", 400);
  }

  const admin = await prisma.admin.findUnique({ where: { username } });

  if (!admin) {
    return jsonError("credenciales invalidas", 401);
  }

  const isValid = await bcrypt.compare(password, admin.password);

  if (!isValid) {
    return jsonError("credenciales invalidas", 401);
  }

  const token = signAdminToken({
    sub: admin.id,
    username: admin.username,
    role: admin.role,
  });

  const response = NextResponse.json({ ok: true });

  response.cookies.set(ADMIN_AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return response;
}
