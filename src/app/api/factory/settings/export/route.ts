import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { getFactorySettingsCenterData } from "@/modules/manufacturing/factory-settings-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { toSafeErrorResponse } from "@/server/errors";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_SETTINGS_READ);
    const snapshot = await getFactorySettingsCenterData(ctx.organizationId);

    const exportPayload = {
      schemaVersion: "1.0",
      exportedAt: new Date().toISOString(),
      factoryProfile: snapshot.profile,
      domains: snapshot.domains,
      versions: snapshot.versions,
      departments: snapshot.departments,
    };

    return new NextResponse(JSON.stringify(exportPayload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="packntry-factory-settings.json"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
