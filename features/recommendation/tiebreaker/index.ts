import type { CategoryCalculatedScore } from "../score-calculator";

export const INFERENCE_CONFIG = {
  UMBRAL_ACTIVACION_MINIMA: 40.0,
  MARGEN_SEPARACION_DELTA: 15.0,
  UMBRAL_VARIANZA_RUIDO: 2.0,
};

export type DecisionResult = {
  type: "REVISION_ACLARATORIA" | "PLAN_MANTENIMIENTO_GENERAL" | "PLAN_ESPECIFICO_UNICO" | "PLAN_HIBRIDO_COMBINADO";
  primaryCategoryId: number;
  secondaryCategoryId?: number;
  confidence: "ALTO" | "MODERADO" | "N/A";
  message: string;
};

export function resolveRecommendationDecision(scores: CategoryCalculatedScore[]): DecisionResult {
  if (!Array.isArray(scores) || scores.length === 0) {
    throw new Error("No hay puntuaciones disponibles para procesar la recomendación.");
  }

  const categoryIds = new Set<number>();
  for (const [index, score] of scores.entries()) {
    if (
      !score ||
      !Number.isInteger(score.categoryId) ||
      score.categoryId <= 0 ||
      typeof score.categoryName !== "string" ||
      score.categoryName.trim() === "" ||
      !Number.isFinite(score.rawScore) ||
      score.rawScore < 0 ||
      !Number.isFinite(score.normalizedIndex) ||
      score.normalizedIndex < 0 ||
      score.normalizedIndex > 100 ||
      !Number.isFinite(score.variance) ||
      score.variance < 0 ||
      !Array.isArray(score.adjustedValues) ||
      score.adjustedValues.length === 0 ||
      score.adjustedValues.some((value) => !Number.isInteger(value) || value < 1 || value > 5)
    ) {
      throw new Error(`La puntuación de categoría ${index + 1} es inválida.`);
    }

    if (categoryIds.has(score.categoryId)) {
      throw new Error(`La categoría ${score.categoryId} está duplicada en las puntuaciones.`);
    }
    categoryIds.add(score.categoryId);
  }

  const sortedScores = [...scores].sort(
    (a, b) => b.normalizedIndex - a.normalizedIndex || a.categoryId - b.categoryId,
  );
  const top1 = sortedScores[0];
  const top2 = sortedScores[1];

  if (top1.variance > INFERENCE_CONFIG.UMBRAL_VARIANZA_RUIDO) {
    return {
      type: "REVISION_ACLARATORIA",
      primaryCategoryId: top1.categoryId,
      confidence: "N/A",
      message: "Se detectó ambigüedad o respuestas contradictorias en el cuestionario. Se sugiere una revisión o aclaración antes de prescribir un plan.",
    };
  }

  if (top1.normalizedIndex < INFERENCE_CONFIG.UMBRAL_ACTIVACION_MINIMA) {
    return {
      type: "PLAN_MANTENIMIENTO_GENERAL",
      primaryCategoryId: top1.categoryId,
      confidence: "ALTO",
      message: "El usuario se encuentra en un estado general de equilibrio. Se prescribe un Plan General de Mantenimiento y Crecimiento Continuo.",
    };
  }

  if (!top2) {
    return {
      type: "PLAN_ESPECIFICO_UNICO",
      primaryCategoryId: top1.categoryId,
      confidence: "ALTO",
      message: "Necesidad dominante clara identificada en la categoría principal.",
    };
  }

  const deltaI = top1.normalizedIndex - top2.normalizedIndex;

  if (deltaI >= INFERENCE_CONFIG.MARGEN_SEPARACION_DELTA) {
    return {
      type: "PLAN_ESPECIFICO_UNICO",
      primaryCategoryId: top1.categoryId,
      confidence: "ALTO",
      message: `Necesidad dominante clara en '${top1.categoryName}' con un margen de separación del ${deltaI.toFixed(2)}%.`,
    };
  } else {
    return {
      type: "PLAN_HIBRIDO_COMBINADO",
      primaryCategoryId: top1.categoryId,
      secondaryCategoryId: top2.categoryId,
      confidence: "MODERADO",
      message: `Se detectó disonancia compartida entre '${top1.categoryName}' y '${top2.categoryName}' (Diferencia menor al ${INFERENCE_CONFIG.MARGEN_SEPARACION_DELTA}%). Se genera un Plan Híbrido Combinado.`,
    };
  }
}