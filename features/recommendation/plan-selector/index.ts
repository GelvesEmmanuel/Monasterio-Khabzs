import { prisma } from "@/infrastructure/db/prisma/client";

export type SelectedPlan = {
  id: number;
  title: string;
  description: string | null;
  pdfUrl: string;
};

export async function selectPlan(categoryId: number): Promise<SelectedPlan> {
  const plan = await prisma.spiritualPlan.findFirst({
    where: { categoryId },
    orderBy: { id: "asc" },
  });

  if (!plan) {
    throw new Error("No hay plan espiritual asociado a la categoria ganadora");
  }

  return plan;
}
