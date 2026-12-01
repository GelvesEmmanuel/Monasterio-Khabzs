import { prisma } from "@/infrastructure/db/prisma/client";
import type { DecisionResult } from "../tiebreaker";

export type SelectedPlanDetails = {
  id: number;
  title: string;
  description: string | null;
  pdfUrl: string;
  categoryId: number | null;
};

export type ResolvedPlanResult = {
  decisionType: DecisionResult["type"];
  primaryPlan: SelectedPlanDetails;
  secondaryPlan: SelectedPlanDetails | null;
  message: string;
};

function toSelectedPlanDetails(plan: {
  id: number;
  title: string;
  description: string | null;
  pdf_url: string;
  category_id: number | null;
}): SelectedPlanDetails {
  return {
    id: plan.id,
    title: plan.title,
    description: plan.description,
    pdfUrl: plan.pdf_url,
    categoryId: plan.category_id,
  };
}

export async function selectPlanByDecision(decision: DecisionResult): Promise<ResolvedPlanResult> {
  if (decision.type === "PLAN_MANTENIMIENTO_GENERAL") {
    const maintenancePlan = await prisma.spiritual_plans.findFirst({
      where: { category_id: null },
      orderBy: { id: "asc" },
    });

    if (!maintenancePlan) {
      throw new Error("No hay un plan de mantenimiento registrado.");
    }

    return {
      decisionType: decision.type,
      primaryPlan: toSelectedPlanDetails(maintenancePlan),
      secondaryPlan: null,
      message: decision.message,
    };
  }

  const primaryPlan = await prisma.spiritual_plans.findFirst({
    where: { category_id: decision.primaryCategoryId },
    orderBy: { id: "asc" },
  });

  if (!primaryPlan) {
    throw new Error(`No hay plan espiritual asociado a la categoría primaria ID: ${decision.primaryCategoryId}`);
  }

  if (decision.type === "PLAN_HIBRIDO_COMBINADO") {
    if (!decision.secondaryCategoryId) {
      throw new Error("La decisión de plan híbrido no incluye una categoría secundaria.");
    }

    const secondaryPlan = await prisma.spiritual_plans.findFirst({
      where: { category_id: decision.secondaryCategoryId },
      orderBy: { id: "asc" },
    });

    if (!secondaryPlan) {
      throw new Error(`No hay plan espiritual asociado a la categoría secundaria ID: ${decision.secondaryCategoryId}`);
    }

    return {
      decisionType: decision.type,
      primaryPlan: toSelectedPlanDetails(primaryPlan),
      secondaryPlan: secondaryPlan ? toSelectedPlanDetails(secondaryPlan) : null,
      message: decision.message,
    };
  }

  return {
    decisionType: decision.type,
    primaryPlan: toSelectedPlanDetails(primaryPlan),
    secondaryPlan: null,
    message: decision.message,
  };
}