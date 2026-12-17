import { eq } from "drizzle-orm";
import { recordSecurityEvent } from "@/server/auth/audit";
import { getAuth } from "@/server/auth/better-auth";
import { ROLE_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { closeDatabasePool } from "@/server/db/pool";
import { roles, userPlatformRoles, users } from "@/server/db/schema";

/**
 * Secure one-time Super Admin provisioning script.
 * Requires explicit ADMIN_EMAIL and ADMIN_PASSWORD environment variables
 * supplied at invocation time (never hardcoded, never committed).
 */
async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;
  const displayName = process.env.ADMIN_DISPLAY_NAME?.trim() || "Packntry Super Admin";

  if (!email || !password) {
    console.error(
      "USAGE: Set ADMIN_EMAIL and ADMIN_PASSWORD (min 10 chars) in the process environment before running."
    );
    process.exit(1);
  }
  if (password.length < 10) {
    console.error("ERROR: ADMIN_PASSWORD must be at least 10 characters.");
    process.exit(1);
  }

  const db = getDb();
  const [superAdminRole] = await db
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.code, ROLE_CODES.SUPER_ADMIN))
    .limit(1);

  if (!superAdminRole) {
    console.error(
      "ERROR: super_admin role not found. Run `npx tsx scripts/auth/sync-rbac.ts` first."
    );
    process.exit(1);
  }

  const existingAdmins = await db
    .select({ id: userPlatformRoles.id })
    .from(userPlatformRoles)
    .where(eq(userPlatformRoles.roleId, superAdminRole.id))
    .limit(1);

  if (existingAdmins.length > 0) {
    console.error("REFUSED: A Super Admin already exists. Duplicate provisioning is blocked.");
    process.exit(1);
  }

  const auth = getAuth();
  const created = await auth.api.signUpEmail({
    body: {
      email,
      password,
      name: displayName,
    },
  });

  if (!created?.user?.id) {
    console.error("ERROR: Failed to provision Super Admin user.");
    process.exit(1);
  }

  await db
    .update(users)
    .set({ status: "active", emailVerified: true })
    .where(eq(users.id, created.user.id));

  await db.insert(userPlatformRoles).values({
    userId: created.user.id,
    roleId: superAdminRole.id,
  });

  await recordSecurityEvent({
    eventType: "auth.super_admin.provisioned",
    actorUserId: created.user.id,
    targetId: created.user.id,
    outcome: "success",
  });

  console.info("OK: Super Admin provisioned. Enroll TOTP MFA before accessing /su.");
}

main()
  .catch((err) => {
    console.error("ERROR:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await closeDatabasePool();
  });
