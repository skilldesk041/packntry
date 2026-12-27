import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryEmployees, hrEmployeeDocuments } from "@/server/db/schema";
import { NotFoundError, toSafeErrorResponse, ValidationError } from "@/server/errors";
import { hrDocumentCreateSchema, hrDocumentVerifySchema } from "@/validations/hr";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const db = getDb();
    const items = await db
      .select({
        id: hrEmployeeDocuments.id,
        employeeId: hrEmployeeDocuments.employeeId,
        employeeCode: factoryEmployees.employeeCode,
        fullName: factoryEmployees.fullName,
        docType: hrEmployeeDocuments.docType,
        title: hrEmployeeDocuments.title,
        documentUrl: hrEmployeeDocuments.documentUrl,
        status: hrEmployeeDocuments.status,
        expiryDate: hrEmployeeDocuments.expiryDate,
        remarks: hrEmployeeDocuments.remarks,
        createdAt: hrEmployeeDocuments.createdAt,
      })
      .from(hrEmployeeDocuments)
      .innerJoin(factoryEmployees, eq(hrEmployeeDocuments.employeeId, factoryEmployees.id))
      .where(eq(hrEmployeeDocuments.organizationId, ctx.organizationId))
      .orderBy(desc(hrEmployeeDocuments.createdAt))
      .limit(100)
      .catch(() => []);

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
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_UPDATE);
    const body = await request.json().catch(() => null);
    const parsed = hrDocumentCreateSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid document payload.");
    }

    const db = getDb();
    const [created] = await db
      .insert(hrEmployeeDocuments)
      .values({
        organizationId: ctx.organizationId,
        employeeId: parsed.data.employeeId,
        docType: parsed.data.docType,
        title: parsed.data.title,
        documentUrl: parsed.data.documentUrl,
        expiryDate: parsed.data.expiryDate || null,
        status: "pending",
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

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_UPDATE);
    const body = await request.json().catch(() => null);
    const parsed = hrDocumentVerifySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid verification payload.");
    }

    const db = getDb();
    const [updated] = await db
      .update(hrEmployeeDocuments)
      .set({
        status: parsed.data.status,
        remarks: parsed.data.remarks ?? null,
        verifiedByUserId: ctx.user.userId,
        verifiedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(hrEmployeeDocuments.id, parsed.data.documentId),
          eq(hrEmployeeDocuments.organizationId, ctx.organizationId)
        )
      )
      .returning();

    if (!updated) throw new NotFoundError("Document not found.");
    return NextResponse.json(
      { ok: true, data: updated },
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
