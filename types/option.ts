import type { CategorySummary } from "./category";
import type { QuestionSummary } from "./question";

export type Option = {
  id: number;
  text: string;
  weight: number;
  questionId: number;
  categoryId: number;
  question: QuestionSummary;
  category: CategorySummary;
};

export type OptionPayload = {
  text: string;
  questionId: number;
  categoryId: number;
  weight: number;
};
