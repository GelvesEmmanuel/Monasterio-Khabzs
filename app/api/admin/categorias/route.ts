import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma/client";
import { jsonError, readJsonBody } from "@/lib/api-kit";
import type { CategoryPayload } from "@/types/category";

export async function GET() {
  const categories = await prisma.categories.findMany({
    orderBy: { id: "desc" },
  });

  return NextResponse.json(categories);
}

export async function POST(request: Request) {
  const body = await readJsonBody<CategoryPayload>(request);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";

  if (!name || !description) {
    return jsonError("name y description son obligatorios", 400);
  }

  const category = await prisma.categories.create({
    data: {
      name,
      description,
    },
  });

  return NextResponse.json(category, { status: 201 });
}
