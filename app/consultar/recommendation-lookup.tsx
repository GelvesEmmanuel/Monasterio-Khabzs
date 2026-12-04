"use client";

import { FormEvent, useState } from "react";
import type { StoredRecommendationScores } from "@/features/recommendation/types";

type RecommendationResult = {
  code: string;
  createdAt: string;
  category: { id: number; name: string };
  spiritualPlan: { id: number; title: string; description: string | null; pdfUrl: string };
  scoresJson: StoredRecommendationScores;
  aiFeedback: string;
};

export function RecommendationLookup() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<RecommendationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(null);
    setError(null);

    const normalizedCode = code.trim().toUpperCase();
    if (!/^REC-[A-Z0-9]{6}$/.test(normalizedCode)) {
      setError("Ingresa un código con el formato REC-XXXXXX.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/recomendaciones/${encodeURIComponent(normalizedCode)}`, {
        cache: "no-store",
      });
      if (!response.headers.get("content-type")?.includes("application/json")) {
        throw new Error("No fue posible consultar el código. Intenta nuevamente más tarde.");
      }

      const body = (await response.json()) as RecommendationResult | { error?: string };

      if (!response.ok) {
        throw new Error("error" in body ? body.error : "No fue posible consultar la recomendación.");
      }

      setResult(body as RecommendationResult);
    } catch (lookupError) {
      setError(lookupError instanceof Error ? lookupError.message : "No fue posible consultar la recomendación.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="admin-card flex flex-col gap-4 p-6 sm:flex-row">
        <label className="sr-only" htmlFor="recommendation-code">Código de recomendación</label>
        <input
          id="recommendation-code"
          className="admin-input min-h-12 flex-1 px-4 py-3 uppercase tracking-widest"
          placeholder="REC-XXXXXX"
          maxLength={10}
          autoComplete="off"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
        />
        <button
          type="submit"
          disabled={loading}
          className="admin-btn-primary min-h-12 px-6 py-3 disabled:opacity-60"
        >
          {loading ? "Buscando..." : "Consultar"}
        </button>
      </form>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {result ? (
        <article className="admin-card space-y-6 p-6">
          <header className="space-y-2 text-center">
            <p className="text-xs font-medium uppercase tracking-widest" style={{ color: "var(--muted-foreground)" }}>
              Código {result.code}
            </p>
            <h2 className="text-2xl font-semibold" style={{ color: "var(--primary)" }}>
              {result.scoresJson.decision_type === "PLAN_MANTENIMIENTO_GENERAL"
                ? result.spiritualPlan.title
                : result.category.name ?? "Sin categoria"}
            </h2>
            {result.scoresJson.message ? (
              <p className="text-sm leading-relaxed" style={{ color: "var(--muted-foreground)" }}>
                {result.scoresJson.message}
              </p>
            ) : null}
          </header>

          <section className="space-y-2">
            <h3 className="font-semibold" style={{ color: "var(--primary)" }}>
              Plan recomendado: {result.spiritualPlan.title}
            </h3>
            {result.spiritualPlan.description ? (
              <p className="text-sm leading-relaxed" style={{ color: "var(--muted-foreground)" }}>
                {result.spiritualPlan.description}
              </p>
            ) : null}
            <a
              href={result.spiritualPlan.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="admin-btn-primary inline-flex min-h-11 items-center px-5 py-2"
            >
              Ver plan completo
            </a>
          </section>

          {result.scoresJson.secondary_plan ? (
            <section className="space-y-2">
              <h3 className="font-semibold" style={{ color: "var(--primary)" }}>
                Plan complementario: {result.scoresJson.secondary_plan.title}
              </h3>
              {result.scoresJson.secondary_plan.description ? (
                <p className="text-sm leading-relaxed" style={{ color: "var(--muted-foreground)" }}>
                  {result.scoresJson.secondary_plan.description}
                </p>
              ) : null}
              {result.scoresJson.secondary_plan.pdf_url ? (
                <a
                  href={result.scoresJson.secondary_plan.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="admin-btn-secondary inline-flex min-h-11 items-center px-5 py-2"
                >
                  Ver plan complementario
                </a>
              ) : null}
            </section>
          ) : null}

          {result.scoresJson.scores_por_categoria?.length ? (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold">Puntajes por categoría</h3>
              <div className="space-y-2">
                {result.scoresJson.scores_por_categoria.map((score) => (
                  <div key={score.category_id} className="flex items-center justify-between gap-4 text-sm">
                    <span>{score.category_name}</span>
                    <span className="tabular-nums">{score.normalized_index.toFixed(2)}%</span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {result.scoresJson.question_attribution?.length ? (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold">Respuestas que sustentan la recomendación</h3>
              <ul className="space-y-2 text-sm">
                {result.scoresJson.question_attribution.map((question) => (
                  <li key={question.questionId} className="flex items-start justify-between gap-4">
                    <span>{question.questionText}</span>
                    <span className="shrink-0 tabular-nums">
                      {question.contributionPercentage.toFixed(2)}%
                    </span>
                  </li>
                ))}
              </ul>
              {result.scoresJson.metrics ? (
                <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
                  Confianza: {result.scoresJson.confidence} · Delta I:{" "}
                  {result.scoresJson.metrics.delta_i_percentage_points === null
                    ? "N/A"
                    : `${result.scoresJson.metrics.delta_i_percentage_points.toFixed(2)}%`}{" "}
                  · Varianza intra-categoría (σ²):{" "}
                  {result.scoresJson.metrics.sigma_squared.toFixed(2)}
                </p>
              ) : null}
            </section>
          ) : null}

          {result.aiFeedback && result.aiFeedback !== "Pendiente de IA" ? (
            <section className="rounded-xl p-5" style={{ background: "var(--beige)" }}>
              <h3 className="mb-2 text-sm font-semibold">Tu mensaje personalizado</h3>
              <p className="whitespace-pre-line text-sm leading-relaxed">{result.aiFeedback}</p>
            </section>
          ) : null}
        </article>
      ) : null}
    </div>
  );
}
