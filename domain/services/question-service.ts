// he creado este servicio porque necesito reutilizar las preguntas tanto en el panel administrador tanto como en el chat

import { prisma } from "@/infrastructure/db/prisma/client";

export async function getQuestionsByOrder() {
    return prisma.question.findMany({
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
    })

}