import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { ADMIN_AUTH_COOKIE, signAdminToken } from "@/lib/admin-auth";
import { jsonError, readJsonBody } from "@/lib/api-kit";

type LoginPayload = {
  email: string;
  password: string;
};

export async function POST(request: Request) {
  const body = await readJsonBody<LoginPayload>(request);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!email || !password) {
    return jsonError("email y password son obligatorios", 400);
  }

  const admin = await prisma.admin.findUnique({ where: { email } });

  if (!admin) {
    return jsonError("credenciales invalidas", 401);
  }

  const isValid = await bcrypt.compare(password, admin.password);

  if (!isValid) {
    return jsonError("credenciales invalidas", 401);
  }

  const token = signAdminToken({
    sub: admin.id,
    email: admin.email,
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
