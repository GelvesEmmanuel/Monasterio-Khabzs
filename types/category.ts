export type Category = {
  id: number;
  name: string;
  description: string;
};

export type CategorySummary = Pick<Category, "id" | "name">;

export type CategoryPayload = {
  name: string;
  description: string;
};
