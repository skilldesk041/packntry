import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";

export function handleFactoryApiError(error: unknown) {
  const safe = toSafeErrorResponse(error);
  return NextResponse.json(safe.body, {
    status: safe.statusCode,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function handleFactoryMutation<T>(
  request: Request,
  schema: ZodType<T>,
  executor: (data: T) => Promise<unknown>
) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message || "Invalid factory request.");
    }
    const result = await executor(parsed.data);
    return NextResponse.json(
      { ok: true, data: result ?? null },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
