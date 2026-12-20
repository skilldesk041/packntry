import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  assignEmployeeShift,
  listAttendanceAndShifts,
  recordEmployeeAttendance,
} from "@/modules/manufacturing/onboarding-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const data = await listAttendanceAndShifts(ctx);
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_UPDATE);
    const body = (await request.json()) as Record<string, unknown>;
    if ("shiftId" in body && "effectiveFrom" in body) {
      const assignment = await assignEmployeeShift(ctx, body);
      return NextResponse.json({ assignment }, { status: 201 });
    }
    const record = await recordEmployeeAttendance(ctx, body);
    return NextResponse.json({ record }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
