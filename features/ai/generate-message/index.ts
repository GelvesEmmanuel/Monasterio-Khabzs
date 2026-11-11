import { generateText } from "@/infrastructure/services/ai-provider/gemini";
import type { CategoryCalculatedScore } from "@/features/recommendation/score-calculator";
import type { DecisionResult } from "@/features/recommendation/tiebreaker";

export type GenerateMessageParams = {
  userName: string;
  categoryName: string;
  planTitle: string;
  planDescription?: string;
  secondaryPlanTitle?: string;
  decision: DecisionResult;
  scores: CategoryCalculatedScore[];
};

function formatScores(scores: CategoryCalculatedScore[]): string {
  return [...scores]
    .sort((a, b) => b.normalizedIndex - a.normalizedIndex)
    .map((score) => `- ${score.categoryName}: ${score.normalizedIndex}% (varianza: ${score.variance})`)
    .join("\n");
}

function buildPrompt(params: GenerateMessageParams): string {
  return `Eres un guía espiritual compasivo y cálido llamado "Guía del Monasterio Khabsz".

Contexto:
- Usuario: ${params.userName}
- Categoría espiritual detectada: ${params.categoryName}
- Puntajes por categoría:
${formatScores(params.scores)}
- Tipo de decisión: ${params.decision.type}
- Mensaje del motor de inferencia: ${params.decision.message}
- Plan principal: ${params.planTitle}
- Plan complementario: ${params.secondaryPlanTitle ?? "No aplica"}
- Descripción del plan: ${params.planDescription ?? "No disponible"}

Instrucciones:
1. Redacta un mensaje personalizado y empático para ${params.userName}.
2. Explica qué área espiritual necesita atención según la categoría ganadora.
3. Respeta el tipo y el mensaje de decisión del motor; si es una revisión aclaratoria, no presentes el plan como una prescripción definitiva.
4. Recomienda el plan principal "${params.planTitle}"${params.secondaryPlanTitle ? ` y el plan complementario "${params.secondaryPlanTitle}"` : ""} solo de acuerdo con la decisión.
5. Menciona brevemente los puntajes para dar contexto.
6. Usa un tono cálido, cercano y reflexivo.
7. Firma el mensaje como "— Tu guía espiritual".
8. Responde SOLO con el mensaje, sin introducciones ni metacomentarios.`;
}

const spiritualOpenings = [
  "Querido(a) {userName}, después de escuchar tu corazón, siento que el camino que más resuena contigo en este momento es",
  "{userName}, al observar la sinceridad de tus respuestas, el universo espiritual te guía hacia",
  "Gracias por tu honestidad, {userName}. La sabiduría que buscas se encuentra en",
  "Con cada respuesta, {userName}, has tejido un mapa de tu alma. Tu destino espiritual apunta a",
  "{userName}, en el silencio de tus reflexiones, he encontrado que tu espíritu necesita",
];

const spiritualClosings = [
  "Confía en este proceso. Cada paso que das hacia tu interior es un paso hacia la luz.",
  "Que este plan sea una brújula en tu viaje espiritual. Estoy aquí para acompañarte.",
  "Permite que esta guía ilumine tu camino. La paz que buscas ya está dentro de ti.",
  "Recuerda que no estás solo(a) en este viaje. La espiritualidad es un camino que se camina con el corazón abierto.",
  "Tómate el tiempo necesario para absorber esta guía. Tu alma sabe lo que necesita.",
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildFallbackMessage({
  userName,
  categoryName,
  planTitle,
  secondaryPlanTitle,
  decision,
  scores,
}: GenerateMessageParams): string {
  const opening = pickRandom(spiritualOpenings);
  const closing = pickRandom(spiritualClosings);

  const topCategories = [...scores]
    .sort((a, b) => b.normalizedIndex - a.normalizedIndex)
    .slice(0, 3)
    .map((score) => `${score.categoryName} (${score.normalizedIndex}%)`)
    .join(", ");

  if (decision.type === "REVISION_ACLARATORIA") {
    return `${opening.replace("{userName}", userName)} **${categoryName}**.

Tus respuestas muestran señales que conviene aclarar antes de sugerir un camino concreto. ${decision.message}

Tus puntajes actuales son: ${topCategories}.

${closing}

Con amor y luz,
— Tu guía espiritual`;
  }

  const planNames = secondaryPlanTitle
    ? `"${planTitle}" y "${secondaryPlanTitle}"`
    : `"${planTitle}"`;

  return `${opening.replace("{userName}", userName)} **${categoryName}**.

${decision.message}

${secondaryPlanTitle ? "Los planes que acompañan esta recomendación son" : "El plan que acompaña esta recomendación es"} ${planNames}, para nutrir y fortalecer tu camino en esta área.

Tus puntajes por categoría son:
${topCategories}.

${closing}

Con amor y luz,
— Tu guía espiritual`;
}

export async function generateAifeedback(params: GenerateMessageParams): Promise<string> {
  try {
    const prompt = buildPrompt(params);
    const aiMessage = await generateText(prompt);
    return aiMessage;
  } catch (error) {
    console.warn("Error al generar mensaje con IA, usando fallback:", error);
    return buildFallbackMessage(params);
  }
}
