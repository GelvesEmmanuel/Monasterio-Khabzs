import assert from "node:assert/strict";
import test from "node:test";
import { calculateScores, type ResponseOptionWithDetails } from "./index";

function makeResponse(overrides: Partial<ResponseOptionWithDetails["option"]> = {}): ResponseOptionWithDetails {
  return {
    option: {
      id: 1,
      questionId: 1,
      questionOrder: 1,
      questionText: "¿Cómo te sientes?",
      categoryId: 1,
      weight: 1,
      ordinalValue: 3,
      category: { id: 1, name: "Bienestar" },
      ...overrides,
    },
  };
}

test("calcula el puntaje con respuestas disponibles sin penalizar preguntas omitidas", () => {
  const scores = calculateScores([makeResponse()]);

  assert.equal(scores.length, 1);
  assert.equal(scores[0].categoryId, 1);
  assert.equal(scores[0].normalizedIndex, 60);
  assert.equal(scores[0].questionAttribution.length, 1);
});

test("rechaza respuestas duplicadas para una pregunta", () => {
  assert.throws(
    () => calculateScores([makeResponse(), makeResponse({ id: 2 })]),
    /más de una respuesta/,
  );
});
