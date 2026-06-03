export type GenerateMessageParams = {
  userName: string;
  categoryName: string;
  planTitle: string;
  scores: Record<string, number>;
};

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

export function generateAifeedback({ userName, categoryName, planTitle, scores }: GenerateMessageParams): string {
  const opening = pickRandom(spiritualOpenings);
  const closing = pickRandom(spiritualClosings);

  const topCategories = Object.entries(scores)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
    .map(([name, score]) => `${name} (${score} puntos)`)
    .join(", ");

  const feedback = `${opening.replace("{userName}", userName)} **${categoryName}**.

Tu plan recomendado es "${planTitle}", un plan diseñado especialmente para nutrir y fortalecer tu camino en esta área.

Tus puntajes reflejan un equilibrio espiritual:
${topCategories}.

${closing}

Con amor y luz,
— Tu guía espiritual`;

  return feedback;
}
