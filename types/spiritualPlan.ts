import type { CategorySummary } from "./category";

export type SpiritualPlan = {
  id: number;
  categoryId: number;

  title: string;
  description: string | null;

  pdfUrl: string;
  coverImage: string | null;

  createdAt: string | Date;
  updatedAt: string | Date;

  category: CategorySummary;
};

export type SpiritualPlanSummary = Pick<
  SpiritualPlan,
  | "id"
  | "title"
  | "categoryId"
  | "pdfUrl"
  | "coverImage"
> & {
  category: CategorySummary;
};

export type SpiritualPlanPayload = {
  title: string;
  description?: string;

  categoryId: number;

  pdfUrl: string;
  coverImage?: string;
};
