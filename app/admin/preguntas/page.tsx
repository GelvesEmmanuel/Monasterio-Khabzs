import { prisma } from "@/infrastructure/db/prisma/client";
import { PreguntasClient } from "./ui-preguntas-client";

export default async function AdminPreguntasPage() {
  const [categories, questions] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.question.findMany({
      orderBy: [{ order: "asc" }, { id: "desc" }],
      include: {
        options: {
          orderBy: [{ id: "desc" }],
          include: {
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    }),
  ]);

  return <PreguntasClient initialCategories={categories} initialQuestions={questions} />;
}
 
