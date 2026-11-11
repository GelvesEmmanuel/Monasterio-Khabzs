import { prisma } from "@/infrastructure/db/prisma/client";
import { NextResponse } from "next/server";
import { IdRouteContext, jsonError, parsePositiveInt, readJsonBody } from "@/lib/api-kit";
import type { OptionPayload } from "@/types/option";

export async function GET(_: Request, context: IdRouteContext) {
    const { id: rawId } = await context.params;
    const id = parsePositiveInt(rawId);

    if (!id) {
        return jsonError("id invalido", 400);
    }

    const option = await prisma.answerOption.findUnique({
        where: {
            id,
        },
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
    });

    if (!option) {
        return jsonError("opcion no encontrada", 404);
    }
    return NextResponse.json(option);
}

export async function PUT(request: Request, context: IdRouteContext) {
    const { id: rawId } = await context.params;
    const id = parsePositiveInt(rawId);

    if (!id) {
        return jsonError("id invalido", 400);
    }

    const body = await readJsonBody<OptionPayload>(request);
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const questionId = Number(body?.questionId);
    const ordinalValue = Number(body?.ordinalValue);

    if (
        !text ||
        !Number.isInteger(questionId) ||
        questionId <= 0 ||
        !Number.isInteger(ordinalValue) ||
        ordinalValue < 1 ||
        ordinalValue > 5
    ) {
        return jsonError("text, questionId y ordinalValue entre 1 y 5 son obligatorios", 400);
    }

    const [existingOption, question] = await Promise.all([
        prisma.answerOption.findUnique({ where: { id } }),
        prisma.question.findUnique({ where: { id: questionId } }),
    ]);

    if (!existingOption) {
        return jsonError("opcion no encontrada", 404);
    }

    if (!question) {
        return jsonError("pregunta no encontrada", 404);
    }

    const option = await prisma.answerOption.update({
        where: {
            id,
        },
        data: {
            text,
            questionId,
            ordinalValue,
        },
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
    });

    return NextResponse.json(option);
}

export async function DELETE(_: Request, context: IdRouteContext) {
    const { id: rawId } = await context.params;
    const id = parsePositiveInt(rawId);

    if (!id) {
        return jsonError("id invalido", 400);
    }

    const existing = await prisma.answerOption.findUnique({ where: { id } });

    if (!existing) {
        return jsonError("opcion no encontrada", 404);
    }

    await prisma.answerOption.delete({ where: { id } });
    return NextResponse.json({ message: "opcion eliminada" });
}
