import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ error: "ruta no utilizada" }, { status: 404 });
}
