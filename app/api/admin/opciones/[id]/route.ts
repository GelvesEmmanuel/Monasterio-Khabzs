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
                select: {
                    id: true,
                    text: true,
                },
            },
            category: {
                select: {
                    id: true,
                    name: true,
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
    const categoryId = Number(body?.categoryId);
    const weight = Number(body?.weight);

    if (!text || !Number.isInteger(questionId) || questionId <= 0 || !Number.isInteger(categoryId) || categoryId <= 0 || Number.isNaN(weight)) {
        return jsonError("text, questionId, categoryId y weight son obligatorios", 400);
    }

    const [existingOption, question, category] = await Promise.all([
        prisma.answerOption.findUnique({ where: { id } }),
        prisma.question.findUnique({ where: { id: questionId } }),
        prisma.category.findUnique({ where: { id: categoryId } }),
    ]);

    if (!existingOption) {
        return jsonError("opcion no encontrada", 404);
    }

    if (!question) {
        return jsonError("pregunta no encontrada", 404);
    }

    if (!category) {
        return jsonError("categoria no encontrada", 404);
    }

    const option = await prisma.answerOption.update({
        where: {
            id,
        },
        data: {
            text,
            questionId,
            categoryId,
            weight,
        },
        include: {
            question: {
                select: {
                    id: true,
                    text: true,
                },
            },
            category: {
                select: {
                    id: true,
                    name: true,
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
