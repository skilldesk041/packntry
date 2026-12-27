import { NextResponse } from "next/server";
import { listPlatformUsers } from "@/modules/platform/admin-service";
import { recordSecurityEvent } from "@/server/auth/audit";
import { requireSuperAdminWithMfa } from "@/server/auth/guards";
import { toSafeErrorResponse } from "@/server/errors";

function csvCell(value: unknown): string {
  const str = String(value ?? "");
  // Prevent CSV formula injection (=, +, -, @, tab, CR)
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  try {
    const actor = await requireSuperAdminWithMfa();
    const url = new URL(request.url);
    const search = url.searchParams.get("search") ?? undefined;
    const status = url.searchParams.get("status") ?? undefined;
    const role = url.searchParams.get("role") ?? undefined;
    const verified = url.searchParams.get("verified") ?? undefined;
    const sort = url.searchParams.get("sort") ?? undefined;

    const result = await listPlatformUsers({
      search,
      status,
      role,
      verified,
      sort,
      page: 1,
      pageSize: 100,
    });

    const header = [
      "User ID",
      "Full Name",
      "Email",
      "Roles",
      "Status",
      "Email Verified",
      "2FA Enabled",
      "Created At",
    ].join(",");

    const lines = result.items.map((u) =>
      [
        csvCell(u.id),
        csvCell(u.displayName ?? ""),
        csvCell(u.email),
        csvCell(u.roles.join("; ")),
        csvCell(u.status),
        csvCell(u.emailVerified ? "Yes" : "No"),
        csvCell(u.twoFactorEnabled ? "Yes" : "No"),
        csvCell(u.createdAt.toISOString()),
      ].join(",")
    );

    await recordSecurityEvent({
      eventType: "admin.users.exported",
      actorUserId: actor.userId,
      outcome: "success",
      metadata: { exportedCount: result.items.length, status, role, search },
    });

    return new NextResponse([header, ...lines].join("\r\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="packntry-users-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, { status: safe.statusCode });
  }
}
