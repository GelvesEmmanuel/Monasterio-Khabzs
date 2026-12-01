import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { IdRouteContext, jsonError, parsePositiveInt, readJsonBody } from "@/lib/api-kit";
import type { CategoryPayload } from "@/types/category";

export async function GET(_: Request, context: IdRouteContext) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);

  if (!id) {
    return jsonError("id invalido", 400);
  }

  const category = await prisma.categories.findUnique({ where: { id } });

  if (!category) {
    return jsonError("categoria no encontrada", 404);
  }

  return NextResponse.json(category);
}

export async function PUT(request: Request, context: IdRouteContext) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);

  if (!id) {
    return jsonError("id invalido", 400);
  }

  const body = await readJsonBody<CategoryPayload>(request);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";

  if (!name || !description) {
    return jsonError("name y description son obligatorios", 400);
  }

  const existing = await prisma.categories.findUnique({ where: { id } });

  if (!existing) {
    return jsonError("categoria no encontrada", 404);
  }

  const category = await prisma.categories.update({
    where: { id },
    data: { name, description },
  });

  return NextResponse.json(category);
}

export async function DELETE(_: Request, context: IdRouteContext) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);

  if (!id) {
    return jsonError("id invalido", 400);
  }

  const existing = await prisma.categories.findUnique({ where: { id } });

  if (!existing) {
    return jsonError("categoria no encontrada", 404);
  }

  await prisma.categories.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
