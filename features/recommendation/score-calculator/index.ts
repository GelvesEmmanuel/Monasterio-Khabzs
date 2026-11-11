export type ResponseOptionWithDetails = {
  option: {
    id: number;
    categoryId: number;
    weight: number;
    ordinalValue: number;
    category: {
      id: number;
      name: string;
    };
  };
};

export type CategoryCalculatedScore = {
  categoryId: number;
  categoryName: string;
  rawScore: number;
  normalizedIndex: number;
  variance: number;
  adjustedValues: number[];
};

export function calculateScores(responses: ResponseOptionWithDetails[]): CategoryCalculatedScore[] {
  if (!Array.isArray(responses) || responses.length === 0) {
    throw new Error("Se requiere al menos una respuesta para calcular puntuaciones.");
  }

  const categoryDataMap = new Map<number, {
    name: string;
    totalWeightedScore: number;
    maxPossibleWeightedScore: number;
    adjustedValues: number[];
  }>();

  for (const [index, response] of responses.entries()) {
    const option = response?.option;
    if (
      !option ||
      !Number.isInteger(option.id) ||
      option.id <= 0 ||
      !Number.isInteger(option.categoryId) ||
      option.categoryId <= 0 ||
      !Number.isInteger(option.category?.id) ||
      option.category.id !== option.categoryId ||
      !Number.isFinite(option.weight) ||
      option.weight <= 0 ||
      !Number.isInteger(option.ordinalValue) ||
      option.ordinalValue < 1 ||
      option.ordinalValue > 5 ||
      typeof option.category?.name !== "string" ||
      option.category.name.trim() === ""
    ) {
      throw new Error(`La respuesta ${index + 1} contiene datos inválidos.`);
    }

    const { categoryId, weight, ordinalValue } = option;
    const categoryName = option.category.name.trim();
    const adjustedNeed = 6 - ordinalValue;

    if (!categoryDataMap.has(categoryId)) {
      categoryDataMap.set(categoryId, {
        name: categoryName,
        totalWeightedScore: 0,
        maxPossibleWeightedScore: 0,
        adjustedValues: [],
      });
    }

    const catData = categoryDataMap.get(categoryId)!;
    if (catData.name !== categoryName) {
      throw new Error(`La categoría ${categoryId} tiene nombres inconsistentes.`);
    }

    catData.totalWeightedScore += weight * adjustedNeed;
    catData.maxPossibleWeightedScore += weight * 5;
    catData.adjustedValues.push(adjustedNeed);

    if (
      !Number.isFinite(catData.totalWeightedScore) ||
      !Number.isFinite(catData.maxPossibleWeightedScore)
    ) {
      throw new Error(`Los pesos de la categoría ${categoryId} exceden el rango calculable.`);
    }
  }

  const results: CategoryCalculatedScore[] = [];

  for (const [categoryId, data] of categoryDataMap.entries()) {
    const normalizedIndex = (data.totalWeightedScore / data.maxPossibleWeightedScore) * 100;
    const variance = calculateVariance(data.adjustedValues);

    results.push({
      categoryId,
      categoryName: data.name,
      rawScore: data.totalWeightedScore,
      normalizedIndex: Number(normalizedIndex.toFixed(2)),
      variance: Number(variance.toFixed(2)),
      adjustedValues: data.adjustedValues,
    });
  }

  return results.sort(
    (a, b) => b.normalizedIndex - a.normalizedIndex || a.categoryId - b.categoryId,
  );
}

function calculateVariance(values: number[]): number {
  if (values.length <= 1) return 0;

  const mean = values.reduce((acc, val) => acc + val, 0) / values.length;
  const squareDiffs = values.reduce((acc, val) => acc + (val - mean) ** 2, 0);

  return squareDiffs / (values.length - 1);
}
