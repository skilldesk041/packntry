import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryDepartments } from "@/server/db/schema";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { hrDepartmentCreateSchema } from "@/validations/hr";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const items = await getDb()
      .select({
        id: factoryDepartments.id,
        code: factoryDepartments.code,
        name: factoryDepartments.name,
        description: factoryDepartments.description,
        status: factoryDepartments.status,
      })
      .from(factoryDepartments)
      .where(eq(factoryDepartments.organizationId, ctx.organizationId))
      .orderBy(asc(factoryDepartments.name));

    return NextResponse.json(
      { ok: true, data: items },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_DEPARTMENTS_MANAGE);
    const body = await request.json().catch(() => null);
    const parsed = hrDepartmentCreateSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid department payload.");
    }

    const [created] = await getDb()
      .insert(factoryDepartments)
      .values({
        organizationId: ctx.organizationId,
        code: parsed.data.code.toUpperCase(),
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        status: "active",
      })
      .returning();

    return NextResponse.json(
      { ok: true, data: created },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
