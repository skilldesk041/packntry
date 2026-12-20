import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { generateCsvTemplate } from "@/modules/manufacturing/onboarding-math";
import { listImportBatches, processBulkImport } from "@/modules/manufacturing/onboarding-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import {
  BULK_IMPORT_TYPES,
  type BulkImportType,
} from "@/server/db/schema/manufacturing/operations";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_READ);
    const templateType = new URL(request.url).searchParams.get("template");
    if (templateType && (BULK_IMPORT_TYPES as readonly string[]).includes(templateType)) {
      const csv = generateCsvTemplate(templateType as BulkImportType);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="packntry-${templateType}-template.csv"`,
        },
      });
    }
    const batches = await listImportBatches(ctx);
    return NextResponse.json({ batches });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_CREATE);
    const body = (await request.json()) as unknown;
    const result = await processBulkImport(ctx, body);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
