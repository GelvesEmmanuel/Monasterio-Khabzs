import { GoogleGenAI } from "@google/genai";

const MODEL = "gemini-3-flash-preview";

let genAIInstance: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!genAIInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY no configurada");
    }
    genAIInstance = new GoogleGenAI({ apiKey });
  }
  return genAIInstance;
}

export async function generateText(prompt: string): Promise<string> {
  const genAI = getClient();

  const response = await genAI.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      temperature: 0.7,
      maxOutputTokens: 2000,
      topP: 0.95,
    },
  });

const text = response.text || "";   console.log("GEMINI RESPONSE:");
console.log(text);


  if (!text) {
    throw new Error("Gemini devolvio una respuesta vacia");
  }

  return text.trim();
}
