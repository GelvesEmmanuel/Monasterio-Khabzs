import { prisma } from "@/infrastructure/db/prisma/client";
import { PlansClient } from "./ui-planes-client";

export default async function AdminPlanesPage() {
  const [categories, plans] = await Promise.all([
    prisma.categories.findMany({ orderBy: { name: "asc" } }),
    prisma.spiritual_plans.findMany({
      orderBy: { created_at: "desc" },
      include: {
        categories: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),
  ]);

  const mappedPlans = plans.map((plan) => ({
    ...plan,
    categoryId: plan.category_id,
    category: plan.categories,
    pdfUrl: plan.pdf_url,
    coverImage: plan.cover_image,
    createdAt: plan.created_at,
    updatedAt: plan.updated_at,
  }));

  return <PlansClient initialCategories={categories} initialPlans={mappedPlans} />;
}
