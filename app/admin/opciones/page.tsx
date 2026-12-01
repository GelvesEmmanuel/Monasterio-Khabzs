import { prisma } from "@/infrastructure/db/prisma/client";
import { OptionsClient } from "./ui-options-client";

export default async function AdminOptionsPage() {
  const [categories, questions, options] = await Promise.all([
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
      },
    }),

    prisma.options.findMany({
      orderBy: [{ id: "desc" }],
      include: {
        questions: {
          include: {
            categories: {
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

  const mappedQuestions = questions.map((question) => ({
    ...question,
    categoryId: question.category_id,
    category: question.categories,
  }));
  const mappedOptions = options.map((option) => ({
    ...option,
    ordinalValue: option.ordinal_value,
    questionId: option.question_id,
    question: {
      ...option.questions,
      categoryId: option.questions.category_id,
      category: option.questions.categories,
    },
  }));

  return <OptionsClient initialCategories={categories} initialQuestions={mappedQuestions} initialOptions={mappedOptions} />;
}
