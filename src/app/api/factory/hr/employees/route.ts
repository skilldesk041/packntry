import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { createHrEmployee, listHrEmployees } from "@/modules/manufacturing/hr-service";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { hrCreateEmployeeSchema } from "@/validations/hr";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const url = new URL(request.url);
    const data = await listHrEmployees(ctx.organizationId, {
      search: url.searchParams.get("search") ?? undefined,
      departmentId: url.searchParams.get("departmentId") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      page: Number(url.searchParams.get("page") ?? 1),
      pageSize: Number(url.searchParams.get("pageSize") ?? 20),
    });
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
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
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_INVITE);
    const body = await request.json().catch(() => null);
    const parsed = hrCreateEmployeeSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid employee data.");
    }
    const created = await createHrEmployee(ctx.organizationId, parsed.data);

    await recordSecurityEvent({
      eventType: "factory.hr.employee_created",
      actorUserId: ctx.user.userId,
      organizationId: ctx.organizationId,
      targetId: created.id,
      outcome: "success",
      metadata: { employeeCode: created.employeeCode },
    });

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
