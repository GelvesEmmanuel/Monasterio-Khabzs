import { prisma } from "@/infrastructure/db/prisma/client";
import { PreguntasClient } from "./ui-preguntas-client";

export default async function AdminPreguntasPage() {
  const [categories, questions] = await Promise.all([
    prisma.categories.findMany({ orderBy: { name: "asc" } }),
    prisma.questions.findMany({
      orderBy: [{ order: "asc" }, { id: "desc" }],
      include: {
        categories: {
          select: {
            id: true,
            name: true,
          },
        },
        options: { orderBy: [{ id: "desc" }] },
      },
    }),
  ]);

  const mappedQuestions = questions.map((question) => ({
    ...question,
    categoryId: question.category_id,
    category: question.categories,
    options: question.options.map((option) => ({
      ...option,
      questionId: option.question_id,
      ordinalValue: option.ordinal_value,
    })),
  }));

  return <PreguntasClient initialCategories={categories} initialQuestions={mappedQuestions} />;
}
 
