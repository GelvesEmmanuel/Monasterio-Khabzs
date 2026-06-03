import { prisma } from "@/infrastructure/db/prisma/client";
import { PlansClient } from "./ui-planes-client";

export default async function AdminPlanesPage() {
  const [categories, plans] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.spiritualPlan.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),
  ]);

  return <PlansClient initialCategories={categories} initialPlans={plans} />;
}
