import { prisma } from "@/infrastructure/db/prisma/client";

const alignmentLabels = {
  VERY_ALIGNED: "Muy acorde",
  SOMEWHAT_ALIGNED: "Algo acorde",
  LOW_ALIGNMENT: "Poco acorde",
  NOT_ALIGNED: "Nada acorde",
} as const;

function getTopScore(scoresJson: unknown): number | null {
  if (!scoresJson || typeof scoresJson !== "object") return null;
  const metrics = (scoresJson as { metrics?: unknown }).metrics;
  if (!metrics || typeof metrics !== "object") return null;
  const top1 = (metrics as { top_1?: unknown }).top_1;
  if (!top1 || typeof top1 !== "object") return null;
  const value = (top1 as { normalized_index?: unknown }).normalized_index;
  return typeof value === "number" ? value : null;
}

export default async function AdminMetricasPage() {
  const [feedbackRows, feedbackAggregate, recommendationRows, completedSessions] =
    await Promise.all([
      prisma.recommendation_feedbacks.findMany({
        orderBy: { created_at: "desc" },
        include: {
          sessions: { select: { id: true, user_name: true } },
          recommendations: {
            include: {
                  categories: { select: { name: true } },
              spiritual_plans: { select: { title: true } },
            },
          },
        },
      }),
      prisma.recommendation_feedbacks.aggregate({
        _avg: { alignment_score: true },
        _count: { _all: true },
      }),
      prisma.recommendations.findMany({
        select: { scores_json: true },
      }),
      prisma.sessions.count({ where: { status: "COMPLETED" } }),
    ]);

  const totalRecommendations = recommendationRows.length;
  const totalFeedback = feedbackAggregate._count._all;
  const averageAlignment = feedbackAggregate._avg.alignment_score ?? 0;
  const responseRate =
    totalRecommendations > 0 ? (totalFeedback / totalRecommendations) * 100 : 0;

  const distribution = new Map<string, number>();
  for (const row of feedbackRows) {
    distribution.set(
      row.alignment_choice,
      (distribution.get(row.alignment_choice) ?? 0) + 1,
    );
  }

  const topScores = recommendationRows
    .map((row) => getTopScore(row.scores_json))
    .filter((value): value is number => value !== null);
  const averageTopScore =
    topScores.length > 0
      ? topScores.reduce((sum, value) => sum + value, 0) / topScores.length
      : 0;

  const positiveCount =
    (distribution.get("VERY_ALIGNED") ?? 0) +
    (distribution.get("SOMEWHAT_ALIGNED") ?? 0);
  const positivePercentage =
    totalFeedback > 0 ? (positiveCount / totalFeedback) * 100 : 0;

  const cards = [
    {
      label: "Valoraciones recibidas",
      value: totalFeedback.toString(),
      detail: `${responseRate.toFixed(1)}% de las recomendaciones`,
    },
    {
      label: "Promedio de alineación",
      value: `${averageAlignment.toFixed(2)} / 4`,
      detail: `${positivePercentage.toFixed(1)}% con valoración positiva`,
    },
    {
      label: "Recomendaciones generadas",
      value: totalRecommendations.toString(),
      detail: `${completedSessions} sesiones completadas`,
    },
    {
      label: "Confianza promedio",
      value: `${averageTopScore.toFixed(1)}%`,
      detail: "Promedio del puntaje normalizado principal",
    },
  ];

  return (
    <section className="space-y-8">
      <div className="admin-card p-5 sm:p-8">
        <p className="text-sm" style={{ color: "var(--gold)" }}>
          SEGUIMIENTO DEL ALGORITMO
        </p>
        <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Métricas de recomendaciones</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
          Visualiza cómo perciben las personas la utilidad y alineación de los planes
          recomendados. Los resultados se calculan a partir de las valoraciones cerradas
          y de las métricas guardadas con cada recomendación.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="admin-card p-6">
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {card.label}
            </p>
            <p className="mt-3 text-3xl font-semibold" style={{ color: "var(--primary)" }}>
              {card.value}
            </p>
            <p className="mt-2 text-xs" style={{ color: "var(--text-secondary)" }}>
              {card.detail}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="admin-card min-w-0 p-4 sm:p-6">
          <h2 className="text-xl font-semibold">Distribución de alineación</h2>
          <div className="mt-5 space-y-4">
            {(
              [
                "VERY_ALIGNED",
                "SOMEWHAT_ALIGNED",
                "LOW_ALIGNMENT",
                "NOT_ALIGNED",
              ] as const
            ).map((choice) => {
              const count = distribution.get(choice) ?? 0;
              const percentage = totalFeedback > 0 ? (count / totalFeedback) * 100 : 0;
              return (
                <div key={choice}>
                  <div className="flex justify-between text-sm">
                    <span>{alignmentLabels[choice]}</span>
                    <span style={{ color: "var(--text-secondary)" }}>
                      {count} ({percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <div
                    className="mt-2 h-2 overflow-hidden rounded-full"
                    style={{ background: "var(--beige)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${percentage}%`,
                        background: "var(--primary)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="admin-card min-w-0 p-4 sm:p-6">
          <h2 className="text-xl font-semibold">Cómo interpretar las métricas</h2>
          <ul className="mt-4 space-y-3 text-sm" style={{ color: "var(--text-secondary)" }}>
            <li>
              <strong style={{ color: "var(--foreground)" }}>Alineación:</strong> escala
              de 1 a 4. Una valoración positiva corresponde a “Muy acorde” o “Algo acorde”.
            </li>
            <li>
              <strong style={{ color: "var(--foreground)" }}>Confianza promedio:</strong>
              puntaje normalizado de la categoría principal detectada por el algoritmo.
            </li>
            <li>
              <strong style={{ color: "var(--foreground)" }}>Tasa de respuesta:</strong>
              porcentaje de recomendaciones que recibieron una valoración.
            </li>
          </ul>
        </div>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="border-b p-6" style={{ borderColor: "var(--border)" }}>
          <h2 className="text-xl font-semibold">Últimas valoraciones</h2>
        </div>
        {feedbackRows.length === 0 ? (
          <p className="p-6 text-sm" style={{ color: "var(--text-secondary)" }}>
            Aún no hay valoraciones registradas.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Plan recomendado</th>
                  <th>Categoría</th>
                  <th>Valoración</th>
                  <th>Puntaje</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {feedbackRows.slice(0, 20).map((row) => (
                  <tr key={row.id}>
                    <td>{row.sessions.user_name}</td>
                    <td>{row.recommendations.spiritual_plans.title}</td>
                    <td>{row.recommendations.categories.name}</td>
                    <td>{alignmentLabels[row.alignment_choice]}</td>
                    <td>{row.alignment_score} / 4</td>
                    <td>
                      {new Intl.DateTimeFormat("es-CO", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(row.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
