import { NextResponse } from "next/server";

export type IdRouteContext = {
  params: Promise<{ id: string }>;
};

export function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export function parsePositiveInt(value: string | null | undefined) {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }

  return parsed;
}

export async function readJsonBody<T>(request: Request) {
  return (await request.json().catch(() => null)) as Partial<T> | null;
}
