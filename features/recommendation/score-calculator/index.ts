export type ResponseOption = {
  option: {
    categoryId: number;
    weight: number;
    category: { id: number; name: string };
  };
};

export type CategoryScore = {
  categoryId: number;
  categoryName: string;
  score: number;
};

export function calculateScores(responses: ResponseOption[]): CategoryScore[] {
  const scoresByCategoryId = new Map<number, { name: string; score: number }>();

  for (const response of responses) {
    const current = scoresByCategoryId.get(response.option.categoryId);

    if (!current) {
      scoresByCategoryId.set(response.option.categoryId, {
        name: response.option.category.name,
        score: response.option.weight,
      });
      continue;
    }

    current.score += response.option.weight;
  }

  return [...scoresByCategoryId.entries()]
    .map(([categoryId, value]) => ({
      categoryId,
      categoryName: value.name,
      score: value.score,
    }))
    .sort((a, b) => b.score - a.score);
}
