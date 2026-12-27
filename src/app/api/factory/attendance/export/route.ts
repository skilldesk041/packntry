import { NextResponse } from "next/server";
import { getAttendanceManagerData } from "@/modules/manufacturing/attendance-manager-service";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { toSafeErrorResponse } from "@/server/errors";

function csvCell(value: unknown): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const url = new URL(request.url);
    const date = url.searchParams.get("date") ?? undefined;
    const month = url.searchParams.get("month") ?? undefined;

    const data = await getAttendanceManagerData(ctx.organizationId, { date, month });

    const header = [
      "Employee ID",
      "Employee Name",
      "Department",
      "Shift",
      "Date",
      "Status",
      "Working Hours",
      "Overtime Hours",
      "Late Minutes",
      "Early Departure Minutes",
      "Remarks",
    ].join(",");

    const lines = data.register.map((row) =>
      [
        csvCell(row.employeeCode),
        csvCell(row.fullName),
        csvCell(row.departmentName),
        csvCell(row.shiftName),
        csvCell(data.selectedDate),
        csvCell(row.status),
        csvCell(row.workingHours),
        csvCell(row.overtimeHours),
        csvCell(row.lateMinutes),
        csvCell(row.earlyDepartureMinutes),
        csvCell(row.remarks ?? ""),
      ].join(",")
    );

    await recordSecurityEvent({
      eventType: "factory.attendance.exported",
      actorUserId: ctx.user.userId,
      organizationId: ctx.organizationId,
      outcome: "success",
      metadata: { date: data.selectedDate, rows: data.register.length },
    });

    return new NextResponse([header, ...lines].join("\r\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="packntry-attendance-${data.selectedDate}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, { status: safe.statusCode });
  }
}
