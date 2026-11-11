import { prisma } from "@/infrastructure/db/prisma/client";

export async function getQuestionsByOrder() {
  return prisma.question.findMany({
    orderBy: [{ order: "asc" }, { id: "desc" }],
    include: {
      options: {
        orderBy: [{ id: "desc" }],
      },
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}
