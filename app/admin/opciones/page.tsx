import { prisma } from "@/infrastructure/db/prisma/client";
import { OptionsClient } from "./ui-options-client";

export default async function AdminOptionsPage() {
  const [categories, questions, options] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.question.findMany({
      orderBy: [{ order: "asc" }, { id: "desc" }],
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),

    prisma.answerOption.findMany({
      orderBy: [{ id: "desc" }],
      include: {
        question: {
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

  return <OptionsClient initialCategories={categories} initialQuestions={questions} initialOptions={options} />;
}
