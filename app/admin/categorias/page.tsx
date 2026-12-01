import { prisma } from "@/infrastructure/db/prisma/client";
import { CategoriasClient } from "./ui-categorias-client";

export default async function AdminCategoriasPage() {
  const categories = await prisma.categories.findMany({ orderBy: { id: "desc" } });

  return <CategoriasClient initialCategories={categories} />;
}
