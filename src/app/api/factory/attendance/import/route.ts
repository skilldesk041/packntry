import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryEmployees, hrAttendanceRecords } from "@/server/db/schema";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";

const validStatuses = [
  "present",
  "absent",
  "half_day",
  "paid_leave",
  "unpaid_leave",
  "weekly_off",
  "holiday",
  "not_marked",
] as const;

const importRowSchema = z.object({
  employeeCode: z.string().trim().min(1).max(64),
  workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(validStatuses).optional(),
  workingHours: z.coerce.number().min(0).max(24).optional(),
  overtimeHours: z.coerce.number().min(0).max(16).optional(),
  lateMinutes: z.coerce.number().int().min(0).max(720).optional(),
  remarks: z.string().trim().max(240).optional(),
});

const importPayloadSchema = z.object({
  source: z.enum(["csv_import", "biometric_export"]).default("csv_import"),
  rows: z.array(importRowSchema).min(1).max(1000),
});

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_UPDATE);
    const body = await request.json().catch(() => null);
    const parsed = importPayloadSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid import payload.");
    }

    const db = getDb();
    const employees = await db
      .select({
        id: factoryEmployees.id,
        employeeCode: factoryEmployees.employeeCode,
      })
      .from(factoryEmployees)
      .where(eq(factoryEmployees.organizationId, ctx.organizationId));

    const codeMap = new Map(employees.map((e) => [e.employeeCode.trim().toUpperCase(), e.id]));

    let imported = 0;
    const unmapped: string[] = [];
    const seenKeys = new Set<string>();
    let duplicates = 0;

    await db.transaction(async (tx) => {
      for (const row of parsed.data.rows) {
        const empCodeUpper = row.employeeCode.trim().toUpperCase();
        const employeeId = codeMap.get(empCodeUpper);
        if (!employeeId) {
          unmapped.push(row.employeeCode);
          continue;
        }
        const dedupeKey = `${employeeId}|${row.workDate}`;
        if (seenKeys.has(dedupeKey)) {
          duplicates += 1;
          continue;
        }
        seenKeys.add(dedupeKey);

        const recordValues = {
          organizationId: ctx.organizationId,
          employeeId,
          workDate: row.workDate,
          status: row.status ?? "present",
          workingHours: (row.workingHours ?? 8).toFixed(2),
          overtimeHours: (row.overtimeHours ?? 0).toFixed(2),
          lateMinutes: row.lateMinutes ?? 0,
          remarks: row.remarks || `Imported via ${parsed.data.source}`,
          markedByUserId: ctx.user.userId,
          updatedAt: new Date(),
        };

        await tx
          .insert(hrAttendanceRecords)
          .values(recordValues)
          .onConflictDoUpdate({
            target: [
              hrAttendanceRecords.organizationId,
              hrAttendanceRecords.employeeId,
              hrAttendanceRecords.workDate,
            ],
            set: {
              status: recordValues.status,
              workingHours: recordValues.workingHours,
              overtimeHours: recordValues.overtimeHours,
              lateMinutes: recordValues.lateMinutes,
              remarks: recordValues.remarks,
              markedByUserId: ctx.user.userId,
              updatedAt: new Date(),
            },
          });

        imported += 1;
      }
    });

    await recordSecurityEvent({
      eventType: "factory.attendance.imported",
      actorUserId: ctx.user.userId,
      organizationId: ctx.organizationId,
      outcome: "success",
      metadata: {
        source: parsed.data.source,
        totalRows: parsed.data.rows.length,
        imported,
        duplicates,
        unmappedCount: unmapped.length,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        data: {
          totalRows: parsed.data.rows.length,
          imported,
          duplicates,
          unmapped: Array.from(new Set(unmapped)).slice(0, 50),
        },
      },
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

export async function GET(request: Request) {
  // Downloadable CSV import template
  const url = new URL(request.url);
  if (url.searchParams.get("template") === "1") {
    const csv = [
      "employeeCode,workDate,status,workingHours,overtimeHours,lateMinutes,remarks",
      "EMP-0001,2026-12-26,present,8.00,0.00,0,Imported from biometric CSV",
    ].join("\r\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="packntry-attendance-template.csv"',
        "Cache-Control": "no-store",
      },
    });
  }

  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const db = getDb();
    const [sample] = await db
      .select({ id: factoryEmployees.id })
      .from(factoryEmployees)
      .where(and(eq(factoryEmployees.organizationId, ctx.organizationId)))
      .limit(1);
    return NextResponse.json({ ok: true, hasEmployees: Boolean(sample) });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, { status: safe.statusCode });
  }
}
