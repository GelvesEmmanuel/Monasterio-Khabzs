export type RecommendationDecisionType =
  | "PLAN_ESPECIFICO_UNICO"
  | "PLAN_HIBRIDO_COMBINADO"
  | "PLAN_MANTENIMIENTO_GENERAL"
  | "REVISION_ACLARATORIA";

export type RecommendationConfidence = "ALTO" | "MODERADO" | "N/A";

export type QuestionContribution = {
  questionId: number;
  questionOrder: number;
  questionText: string;
  responseScore: number;
  contributionPercentage: number;
};

export type StoredRecommendationScores = {
  decision_type: RecommendationDecisionType;
  message: string;
  confidence: RecommendationConfidence;
  metrics: {
    top_1: {
      category_id: number;
      category_name: string;
      normalized_index: number;
    };
    top_2: {
      category_id: number;
      category_name: string;
      normalized_index: number;
    } | null;
    delta_i_percentage_points: number | null;
    sigma_squared: number;
  };
  secondary_plan: {
    id: number;
    title: string;
    description: string | null;
    pdf_url: string;
    category_id: number;
  } | null;
  question_attribution: QuestionContribution[];
  scores_por_categoria: {
    category_id: number;
    category_name: string;
    raw_score: number;
    normalized_index: number;
    variance: number;
    adjusted_values: number[];
  }[];
};
