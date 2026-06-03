export type Question = {
  id: number;
  text: string;
  order: number;
};

export type QuestionSummary = Pick<Question, "id" | "text">;

export type QuestionPayload = {
  text: string;
  order: number;
};
