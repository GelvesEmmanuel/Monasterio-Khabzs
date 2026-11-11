import type { CategorySummary } from "./category";
import type { Question } from "./question";

export type Option = {
  id: number;
  text: string;
  ordinalValue: number;
  questionId: number;
  question: Question & {
    category: CategorySummary;
  };
};

export type OptionPayload = {
  text: string;
  questionId: number;
  ordinalValue: number;
};
