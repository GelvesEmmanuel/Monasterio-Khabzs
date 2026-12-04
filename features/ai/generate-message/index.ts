import { generateText } from "@/infrastructure/services/ai-provider/gemini";
import type { CategoryCalculatedScore } from "@/features/recommendation/score-calculator";
import type { DecisionResult } from "@/features/recommendation/tiebreaker";
import type { QuestionContribution } from "@/features/recommendation/types";

export type GenerateMessageParams = {
  userName: string;
  categoryName: string;
  planTitle: string;
  planDescription?: string;
  secondaryPlanTitle?: string;
  decision: DecisionResult;
  scores: CategoryCalculatedScore[];
  questionAttribution: QuestionContribution[];
};

type MaintenanceMessageParams = Pick<
  GenerateMessageParams,
  "userName" | "planTitle" | "planDescription"
>;

// Prompt de IA específico para el plan de mantenimiento general.
function buildMaintenancePrompt({
  userName,
  planTitle,
  planDescription,
}: MaintenanceMessageParams): string {
  return `Eres un guía espiritual compasivo y cercano llamado "Guía del Monasterio Khabsz".

Redacta en español un mensaje cálido, breve y respetuoso para ${userName}.

RESULTADO:
- La recomendación es un plan general de mantenimiento.
- Título del plan: ${planTitle}
- Descripción del plan: ${planDescription ?? "No disponible"}

INSTRUCCIONES:
- Presenta el plan general como resultado, sin afirmar que se detectó una necesidad específica.
- No menciones ni infieras categorías, áreas prioritarias, puntajes, porcentajes, preguntas o respuestas.
- No inventes actividades ni detalles que no aparezcan en la descripción del plan.
- Aclara que la recomendación es orientativa y que la persona decide libremente si desea seguirla.
- Firma exactamente como "— Tu guía espiritual".

Responde únicamente con el mensaje dirigido al usuario, sin introducciones ni metacomentarios.`;
}

// Plantilla de respaldo para el plan de mantenimiento general si la IA no está disponible.
function buildMaintenanceMessage({
  userName,
  planTitle,
  planDescription,
}: MaintenanceMessageParams): string {
  const description = planDescription?.trim()
    ? `\n\n${planDescription.trim()}`
    : "";

  return `Hola, ${userName}. El resultado corresponde a una orientación general de mantenimiento.

Se recomienda el plan "${planTitle}".${description}

Esta orientación es informativa. Puedes revisarla y decidir libremente si deseas seguirla.

— Tu guía espiritual`;
}

function formatScores(scores: CategoryCalculatedScore[]): string {
  return [...scores]
    .sort((a, b) => b.normalizedIndex - a.normalizedIndex)
    .map(
      (score) =>
        `- ${score.categoryName}: ${score.normalizedIndex}% de necesidad de atención`,
    )
    .join("\n");
}

function formatQuestionAttribution(
  attribution?: QuestionContribution[],
): string {
  if (!attribution || attribution.length === 0) {
    return "No disponible";
  }

  return [...attribution]
    .sort(
      (a, b) =>
        b.contributionPercentage - a.contributionPercentage,
    )
    .slice(0, 3)
    .map(
      (q) =>
        `“${q.questionText}” (${q.contributionPercentage}% de participación en el puntaje ponderado de la categoría)`,
    )
    .join("; ");
}

function buildPrompt(params: GenerateMessageParams): string {
  return `Eres un guía espiritual compasivo y cercano llamado "Guía del Monasterio Khabsz".

NORMAS ÉTICAS:
- Utiliza un lenguaje respetuoso, empático, neutral y libre de juicios.
- No realices diagnósticos psicológicos, médicos ni espirituales.
- No califiques a las personas como espiritualmente avanzadas, deficientes o inferiores.
- No generes culpa, miedo, dependencia, presión ni obligación para seguir un plan.
- Respeta las creencias, experiencias y autonomía de cada persona.
- No solicites información personal o íntima innecesaria.
- No inventes emociones, experiencias, motivaciones, problemas o circunstancias que el usuario no haya expresado.
- Presenta la recomendación como una orientación basada en las respuestas disponibles, nunca como una verdad absoluta.
- Recuerda que el usuario es libre de aceptar, rechazar o adaptar la recomendación.

INTERPRETACIÓN DE LOS RESULTADOS:
- Los porcentajes por categoría representan el Índice de Disonancia / Necesidad de Atención. Un valor más alto indica una mayor necesidad relativa de atención según las respuestas registradas. Nunca lo interpretes como una fortaleza, logro o desempeño positivo.
- Estos índices no son diagnósticos ni mediciones absolutas del estado espiritual de una persona.
- Los porcentajes de las preguntas representan su participación en el puntaje ponderado de la categoría. No son porcentajes individuales de necesidad.
- Las preguntas omitidas no deben interpretarse como respuestas positivas o negativas.
- Si la información disponible es limitada, expresa las conclusiones con prudencia. No inventes información para completar los resultados.

DATOS DEL CONSULTANTE:
- Usuario: ${params.userName}
- Categoría con mayor necesidad de atención: ${params.categoryName}
- Índices de necesidad por categoría:
${formatScores(params.scores)}
- Preguntas que sustentan la recomendación:
${formatQuestionAttribution(params.questionAttribution)}
- Tipo de decisión: ${params.decision.type}
- Mensaje del motor de inferencia: ${params.decision.message}
- Plan principal: ${params.planTitle}
- Plan complementario: ${params.secondaryPlanTitle ?? "No aplica"}
- Descripción del plan: ${params.planDescription ?? "No disponible"}

INSTRUCCIONES:
1. Redacta un mensaje personalizado, cálido y reflexivo para ${params.userName}.
2. Explica cuál es el área identificada con mayor necesidad de atención y preséntala como una oportunidad de reflexión y crecimiento, sin juzgar al usuario.
3. Respeta estrictamente el tipo y el mensaje de decisión del motor. No modifiques ni contradigas sus resultados.
4. Recomienda únicamente los planes proporcionados y de acuerdo con el tipo de decisión. Si es una revisión aclaratoria, no presentes el plan como una recomendación definitiva.
5. Menciona brevemente los porcentajes más relevantes y explica correctamente su significado.
6. Relaciona las preguntas proporcionadas con la recomendación, sin inventar respuestas ni atribuirles significados que no tienen.
7. No inventes actividades o prácticas espirituales que no estén respaldadas por la descripción del plan.
8. Evita expresiones alarmistas, deterministas o que atribuyan estados internos no confirmados.
9. Aclara que la recomendación es orientativa, se basa en las respuestas disponibles y que el usuario decide libremente si desea seguirla.
10. No atribuyas importancia personal, creencias, motivaciones o experiencias al usuario únicamente por el contenido de las preguntas. Explica qué aspectos evaluados contribuyeron al resultado, sin afirmar que el usuario los considera importantes o que experimenta situaciones que no expresó.
11. Firma exactamente como "— Tu guía espiritual".

Responde únicamente con el mensaje dirigido al usuario, sin introducciones ni metacomentarios.`;
}

const spiritualOpenings = [
  "Hola, {userName}. Gracias por compartir tus respuestas. A partir de ellas, encontramos una orientación que puede acompañarte en este momento:",
  "{userName}, al revisar tus respuestas, el área que aparece como prioritaria para tu atención es:",
  "Gracias por permitirnos acompañarte en esta reflexión, {userName}. Los resultados sugieren prestar especial atención a:",
  "{userName}, tus respuestas nos permiten identificar un área en la que podrías enfocar tu reflexión y crecimiento:",
];

const spiritualClosings = [
  "Esta recomendación es orientativa. Puedes considerarla con calma y decidir libremente si deseas seguirla.",
  "Toma esta orientación como una referencia, sin presión ni obligación. La decisión final siempre es tuya.",
  "Puedes adaptar esta propuesta a tu propio camino y conservar únicamente aquello que consideres valioso.",
  "Recuerda que estos resultados son una guía basada en tus respuestas, no una evaluación definitiva de quién eres.",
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
  questionAttribution,
}: GenerateMessageParams): string {
  const opening = pickRandom(spiritualOpenings)
    .replace("{userName}", userName);

  const closing = pickRandom(spiritualClosings);

  const topCategories = [...scores]
    .sort((a, b) => b.normalizedIndex - a.normalizedIndex)
    .slice(0, 3)
    .map(
      (score) =>
        `${score.categoryName} (${score.normalizedIndex}%)`,
    )
    .join(", ");

  const evidence = [...(questionAttribution ?? [])]
    .sort(
      (a, b) =>
        b.contributionPercentage - a.contributionPercentage,
    )
    .slice(0, 3)
    .map(
      (question) =>
        `“${question.questionText}” (${question.contributionPercentage}% de participación en el puntaje ponderado)`,
    )
    .join("; ");

  const scoresText = topCategories
    ? `Índices de necesidad identificados: ${topCategories}.`
    : "";

  const evidenceText = evidence
    ? `Las preguntas que más contribuyeron al resultado fueron: ${evidence}.`
    : "";

  if (decision.type === "REVISION_ACLARATORIA") {
    return `${opening} **${categoryName}**.

${decision.message}

${evidenceText}

${scoresText}

Esta revisión busca profundizar en tus respuestas antes de establecer una orientación más concreta.

${closing}

— Tu guía espiritual`;
  }

  const planText =
    decision.type === "PLAN_HIBRIDO_COMBINADO" &&
    secondaryPlanTitle
      ? `Los planes seleccionados son "${planTitle}" y "${secondaryPlanTitle}".`
      : `El plan seleccionado es "${planTitle}".`;

  return `${opening} **${categoryName}**.

${decision.message}

${evidenceText}

${scoresText}

${planText}

Puedes consultar esta propuesta como una oportunidad para dedicar atención a esta área de tu vida espiritual.

${closing}

— Tu guía espiritual`;
}


export async function generateAifeedback(params: GenerateMessageParams): Promise<string> {
  try {
    const prompt =
      params.decision.type === "PLAN_MANTENIMIENTO_GENERAL"
        ? buildMaintenancePrompt(params)
        : buildPrompt(params);
    const aiMessage = await generateText(prompt);
    return aiMessage;
  } catch (error) {
    console.warn("Error al generar mensaje con IA, usando fallback:", error);
    return params.decision.type === "PLAN_MANTENIMIENTO_GENERAL"
      ? buildMaintenanceMessage(params)
      : buildFallbackMessage(params);
  }
}
