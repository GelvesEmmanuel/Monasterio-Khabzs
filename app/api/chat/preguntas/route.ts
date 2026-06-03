import { NextResponse } from "next/server";
import { getQuestionsByOrder } from "@/domain/services/question-service";


export async function GET() {
  const questions = await getQuestionsByOrder();

  return NextResponse.json(questions);
}
