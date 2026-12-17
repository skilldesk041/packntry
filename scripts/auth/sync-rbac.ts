import { eq } from "drizzle-orm";
import { ROLE_PERMISSION_MATRIX, type RoleCode } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { closeDatabasePool } from "@/server/db/pool";
import {
  permissions,
  rolePermissions,
  roles,
  type RoleDomain,
  type RoleScope,
} from "@/server/db/schema";

const ROLE_METADATA: Record<RoleCode, { name: string; scope: RoleScope; domain: RoleDomain }> = {
  super_admin: { name: "Super Admin", scope: "platform", domain: "platform" },
  platform_admin: { name: "Platform Administrator", scope: "platform", domain: "platform" },
  factory_owner: { name: "Factory Owner", scope: "organization", domain: "manufacturing_commerce" },
  factory_manager: {
    name: "Factory Manager",
    scope: "organization",
    domain: "manufacturing_commerce",
  },
  factory_employee: {
    name: "Factory Employee",
    scope: "organization",
    domain: "manufacturing_commerce",
  },
  customer_retail: {
    name: "Retail Customer",
    scope: "organization",
    domain: "manufacturing_commerce",
  },
  customer_business: {
    name: "Business Customer",
    scope: "organization",
    domain: "manufacturing_commerce",
  },
  customer_distributor: {
    name: "Distributor",
    scope: "organization",
    domain: "manufacturing_commerce",
  },
  saas_owner: { name: "Workspace Owner", scope: "organization", domain: "saas" },
  saas_admin: { name: "Workspace Administrator", scope: "organization", domain: "saas" },
  saas_member: { name: "Workspace Member", scope: "organization", domain: "saas" },
};

async function main(): Promise<void> {
  const db = getDb();

  const allPerms = new Set<string>();
  for (const perms of Object.values(ROLE_PERMISSION_MATRIX)) {
    for (const p of perms) allPerms.add(p);
  }

  for (const code of allPerms) {
    await db
      .insert(permissions)
      .values({ code, description: code })
      .onConflictDoNothing({ target: permissions.code });
  }

  for (const [code, meta] of Object.entries(ROLE_METADATA) as Array<
    [RoleCode, { name: string; scope: RoleScope; domain: RoleDomain }]
  >) {
    await db
      .insert(roles)
      .values({
        code,
        name: meta.name,
        scope: meta.scope,
        domain: meta.domain,
      })
      .onConflictDoNothing({ target: roles.code });

    const [roleRow] = await db
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.code, code))
      .limit(1);
    if (!roleRow) continue;

    for (const permCode of ROLE_PERMISSION_MATRIX[code]) {
      const [permRow] = await db
        .select({ id: permissions.id })
        .from(permissions)
        .where(eq(permissions.code, permCode))
        .limit(1);
      if (permRow) {
        await db
          .insert(rolePermissions)
          .values({ roleId: roleRow.id, permissionId: permRow.id })
          .onConflictDoNothing();
      }
    }
  }

  console.info("OK: RBAC roles and permissions synchronized.");
}

main()
  .catch((err) => {
    console.error("ERROR:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await closeDatabasePool();
  });
