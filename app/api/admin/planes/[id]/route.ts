import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { IdRouteContext, jsonError, parsePositiveInt, readJsonBody } from "@/lib/api-kit";
import type { SpiritualPlanPayload } from "@/types/spiritualPlan";

export async function GET(_: Request, context: IdRouteContext) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);

  if (!id) {
    return jsonError("id invalido", 400);
  }

  const plan = await prisma.spiritualPlan.findUnique({
    where: { id },
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!plan) {
    return jsonError("plan no encontrado", 404);
  }

  return NextResponse.json(plan);
}

export async function PUT(request: Request, context: IdRouteContext) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);

  if (!id) {
    return jsonError("id invalido", 400);
  }

  const body = await readJsonBody<SpiritualPlanPayload>(request);
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  const categoryId = Number(body?.categoryId);
  const isMaintenancePlan = body?.categoryId === null;
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const pdfUrl = typeof body?.pdfUrl === "string" ? body.pdfUrl.trim() : "";
  const coverImage = typeof body?.coverImage === "string" ? body.coverImage.trim() : "";

  if (
    !title ||
    !pdfUrl ||
    (!isMaintenancePlan && (!Number.isInteger(categoryId) || categoryId <= 0))
  ) {
    return jsonError("title, pdfUrl y categoryId son obligatorios", 400);
  }

  const [existingPlan, category] = await Promise.all([
    prisma.spiritualPlan.findUnique({ where: { id } }),
    isMaintenancePlan
      ? Promise.resolve(null)
      : prisma.category.findUnique({ where: { id: categoryId } }),
  ]);

  if (!existingPlan) {
    return jsonError("plan no encontrado", 404);
  }

  if (!isMaintenancePlan && !category) {
    return jsonError("categoria no encontrada", 404);
  }

  const plan = await prisma.spiritualPlan.update({
    where: { id },
    data: {
      title,
      description: description || null,
      categoryId: isMaintenancePlan ? null : categoryId,
      pdfUrl,
      coverImage: coverImage || null,
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return NextResponse.json(plan);
}

export async function DELETE(_: Request, context: IdRouteContext) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);

  if (!id) {
    return jsonError("id invalido", 400);
  }

  const existingPlan = await prisma.spiritualPlan.findUnique({ where: { id } });

  if (!existingPlan) {
    return jsonError("plan no encontrado", 404);
  }

  await prisma.spiritualPlan.delete({ where: { id } });
  return NextResponse.json({ ok: true, message: "plan eliminado correctamente" });
}
