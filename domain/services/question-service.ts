import { prisma } from "@/infrastructure/db/prisma/client";

export async function getQuestionsByOrder() {
  return prisma.questions.findMany({
    orderBy: [{ order: "asc" }, { id: "desc" }],
    include: {
      options: {
        orderBy: [{ id: "desc" }],
      },
      categories: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}
