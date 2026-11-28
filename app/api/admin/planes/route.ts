import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { jsonError, parsePositiveInt, readJsonBody } from "@/lib/api-kit";
import type { SpiritualPlanPayload } from "@/types/spiritualPlan";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const categoryIdParam = searchParams.get("categoryId");
  const categoryId = categoryIdParam ? parsePositiveInt(categoryIdParam) : null;

  if (categoryIdParam && !categoryId) {
    return jsonError("categoryId invalido", 400);
  }

  const where = categoryId ? { categoryId } : undefined;

  const plans = await prisma.spiritualPlan.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },

  });

  return NextResponse.json(plans);
}



export async function POST(request: Request) {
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

  const category = isMaintenancePlan
    ? null
    : await prisma.category.findUnique({ where: { id: categoryId } });

  if (!isMaintenancePlan && !category) {
    return jsonError("categoria no encontrada", 404);
  }


  const plan = await prisma.spiritualPlan.create({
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

  return NextResponse.json(plan, { status: 201 });
}
