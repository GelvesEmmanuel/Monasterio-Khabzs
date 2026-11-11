import { prisma } from "@/infrastructure/db/prisma/client";
import type { DecisionResult } from "../tiebreaker";

export type SelectedPlanDetails = {
  id: number;
  title: string;
  description: string | null;
  pdfUrl: string;
  categoryId: number;
};

export type ResolvedPlanResult = {
  decisionType: DecisionResult["type"];
  primaryPlan: SelectedPlanDetails;
  secondaryPlan: SelectedPlanDetails | null;
  message: string;
};

export async function selectPlanByDecision(decision: DecisionResult): Promise<ResolvedPlanResult> {
  const primaryPlan = await prisma.spiritualPlan.findFirst({
    where: { categoryId: decision.primaryCategoryId },
    orderBy: { id: "asc" },
  });

  if (!primaryPlan) {
    throw new Error(`No hay plan espiritual asociado a la categoría primaria ID: ${decision.primaryCategoryId}`);
  }

  if (decision.type === "PLAN_HIBRIDO_COMBINADO") {
    if (!decision.secondaryCategoryId) {
      throw new Error("La decisión de plan híbrido no incluye una categoría secundaria.");
    }

    const secondaryPlan = await prisma.spiritualPlan.findFirst({
      where: { categoryId: decision.secondaryCategoryId },
      orderBy: { id: "asc" },
    });

    if (!secondaryPlan) {
      throw new Error(`No hay plan espiritual asociado a la categoría secundaria ID: ${decision.secondaryCategoryId}`);
    }

    return {
      decisionType: decision.type,
      primaryPlan,
      secondaryPlan,
      message: decision.message,
    };
  }

  return {
    decisionType: decision.type,
    primaryPlan,
    secondaryPlan: null,
    message: decision.message,
  };
}