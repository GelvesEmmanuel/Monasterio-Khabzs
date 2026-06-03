import type { CategoryScore } from "@/features/recommendation/score-calculator";

export type WinnerResult = {
  categoryId: number;
  categoryName: string;
  score: number;
};

export function resolveWinner(scores: CategoryScore[]): WinnerResult {
  if (scores.length === 0) {
    throw new Error("No se pudo calcular categoria ganadora");
  }

  const maxScore = scores[0].score;
  const tied = scores.filter((s) => s.score === maxScore);

  if (tied.length === 1) {
    return tied[0];
  }

  tied.sort((a, b) => a.categoryId - b.categoryId);

  return tied[0];
}
