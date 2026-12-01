import { prisma } from "@/infrastructure/db/prisma/client";

const CODE_PREFIX = "REC-";
const CODE_LENGTH = 6;
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateRawCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return code;
}

export async function generateRecommendationCode(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const raw = generateRawCode();
    const code = `${CODE_PREFIX}${raw}`;

    const existing = await prisma.recommendations.findUnique({ where: { code } });
    if (!existing) {
      return code;
    }
  }

  throw new Error("No se pudo generar un codigo unico para la recomendacion");
}
