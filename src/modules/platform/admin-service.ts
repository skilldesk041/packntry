import "server-only";
import { and, asc, count, desc, eq, gte, ilike, inArray, ne, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getServerEnv } from "@/config/env";
import { recordSecurityEvent } from "@/server/auth/audit";
import { ROLE_CODES } from "@/server/auth/constants";
import { requireSuperAdminWithMfa } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import { checkDatabaseHealth } from "@/server/db/health";
import { getPoolMetricsSnapshot } from "@/server/db/pool";
import {
  cmsPages,
  distributorApplications,
  distributorReviewHistory,
  enquiryNotes,
  enquiryStatusHistory,
  factoryEmployees,
  integrationConfigs,
  membershipRoles,
  organizationMemberships,
  organizations,
  paymentTransactions,
  permissions,
  publicCategories,
  publicEnquiries,
  publicProducts,
  rolePermissions,
  roles,
  saasCoupons,
  saasPlans,
  securityEvents,
  sessions,
  siteSettings,
  softwareProducts,
  userPlatformRoles,
  users,
} from "@/server/db/schema";
import { withTransaction } from "@/server/db/transaction";
import { NotFoundError, ValidationError } from "@/server/errors";
import {
  isValidDistributorTransition,
  isValidEnquiryTransition,
  type categoryMutationSchema,
  type cmsPageMutationSchema,
  type distributorReviewSchema,
  type enquiryNoteSchema,
  type enquiryStatusUpdateSchema,
  type integrationConfigMutationSchema,
  type meraVyaparPromoMutationSchema,
  type organizationStatusMutationSchema,
  type platformSettingsMutationSchema,
  type productPublicationMutationSchema,
  type saasCouponMutationSchema,
  type saasPlanMutationSchema,
  type softwareProductMutationSchema,
  type userStatusMutationSchema,
} from "@/validations/admin";
import type { z } from "zod";

function hasDb(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

export async function getSuperAdminOverview() {
  if (!hasDb()) {
    return {
      configured: false,
      metrics: null,
      recentEvents: [],
    };
  }

  const db = getDb();
  const [
    userCounts,
    orgCount,
    pubProdCount,
    pendingEnqCount,
    pendingDistCount,
    pubSwCount,
    paymentRows,
    recentEvents,
  ] = await Promise.all([
    db.select({ status: users.status, total: count() }).from(users).groupBy(users.status),
    db.select({ total: count() }).from(organizations),
    db
      .select({ total: count() })
      .from(publicProducts)
      .where(eq(publicProducts.status, "published")),
    db.select({ total: count() }).from(publicEnquiries).where(eq(publicEnquiries.status, "new")),
    db
      .select({ total: count() })
      .from(distributorApplications)
      .where(eq(distributorApplications.status, "pending_review")),
    db
      .select({ total: count() })
      .from(softwareProducts)
      .where(eq(softwareProducts.publicationStatus, "published")),
    db
      .select({
        status: paymentTransactions.status,
        amount: paymentTransactions.amount,
      })
      .from(paymentTransactions),
    db
      .select({
        id: securityEvents.id,
        eventType: securityEvents.eventType,
        outcome: securityEvents.outcome,
        createdAt: securityEvents.createdAt,
      })
      .from(securityEvents)
      .orderBy(desc(securityEvents.createdAt))
      .limit(8),
  ]);

  const totalUsers = userCounts.reduce((acc, r) => acc + r.total, 0);
  const activeUsers = userCounts.find((r) => r.status === "active")?.total ?? 0;
  const pendingUsers = userCounts.find((r) => r.status === "pending")?.total ?? 0;
  const suspendedUsers = userCounts.find((r) => r.status === "suspended")?.total ?? 0;

  let capturedRevenue = 0;
  let capturedPayments = 0;
  let pendingPayments = 0;
  let failedPayments = 0;
  for (const p of paymentRows) {
    if (p.status === "captured") {
      capturedPayments += 1;
      capturedRevenue += Number(p.amount ?? 0);
    } else if (p.status === "pending") {
      pendingPayments += 1;
    } else if (p.status === "failed") {
      failedPayments += 1;
    }
  }

  return {
    configured: true,
    metrics: {
      totalUsers,
      activeUsers,
      pendingUsers,
      suspendedUsers,
      totalOrganizations: orgCount[0]?.total ?? 0,
      publishedProducts: pubProdCount[0]?.total ?? 0,
      pendingEnquiries: pendingEnqCount[0]?.total ?? 0,
      pendingDistributors: pendingDistCount[0]?.total ?? 0,
      publishedSoftwareProducts: pubSwCount[0]?.total ?? 0,
      totalPayments: paymentRows.length,
      capturedPayments,
      pendingPayments,
      failedPayments,
      capturedRevenue,
    },
    recentEvents,
  };
}

export interface PlatformUserStats {
  totalUsers: number;
  activeUsers: number;
  pendingApproval: number;
  newThisMonth: number;
  suspendedUsers: number;
  verifiedUsers: number;
}

export async function listPlatformUsers(params?: {
  search?: string;
  status?: string;
  role?: string;
  verified?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}): Promise<{
  items: Array<{
    id: string;
    email: string;
    displayName: string | null;
    status: string;
    emailVerified: boolean;
    twoFactorEnabled: boolean;
    createdAt: Date;
    roles: string[];
  }>;
  totalCount: number;
  hasNextPage: boolean;
  stats: PlatformUserStats;
}> {
  const emptyStats: PlatformUserStats = {
    totalUsers: 0,
    activeUsers: 0,
    pendingApproval: 0,
    newThisMonth: 0,
    suspendedUsers: 0,
    verifiedUsers: 0,
  };
  if (!hasDb()) return { items: [], totalCount: 0, hasNextPage: false, stats: emptyStats };
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params?.pageSize ?? 10));
  const db = getDb();

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const conditions = [];
  if (params?.status && ["active", "suspended", "pending", "deactivated"].includes(params.status)) {
    conditions.push(
      eq(users.status, params.status as "active" | "suspended" | "pending" | "deactivated")
    );
  }
  if (params?.verified === "yes") {
    conditions.push(eq(users.emailVerified, true));
  } else if (params?.verified === "no") {
    conditions.push(eq(users.emailVerified, false));
  }
  if (params?.search) {
    const p = `%${params.search.trim()}%`;
    const cond = or(
      ilike(users.email, p),
      ilike(users.displayName, p),
      sql`${users.id}::text ILIKE ${p}`
    );
    if (cond) conditions.push(cond);
  }

  if (params?.role) {
    const [platformMatches, factoryMatches] = await Promise.all([
      db
        .select({ userId: userPlatformRoles.userId })
        .from(userPlatformRoles)
        .innerJoin(roles, eq(userPlatformRoles.roleId, roles.id))
        .where(eq(roles.code, params.role)),
      db
        .select({ userId: organizationMemberships.userId })
        .from(organizationMemberships)
        .innerJoin(organizations, eq(organizationMemberships.organizationId, organizations.id))
        .innerJoin(factoryEmployees, eq(factoryEmployees.membershipId, organizationMemberships.id))
        .innerJoin(membershipRoles, eq(membershipRoles.membershipId, organizationMemberships.id))
        .innerJoin(roles, eq(membershipRoles.roleId, roles.id))
        .where(
          and(
            eq(roles.code, params.role),
            eq(organizations.organizationType, "packntry_internal"),
            eq(organizationMemberships.status, "active"),
            eq(factoryEmployees.employmentStatus, "active")
          )
        ),
    ]);
    const matchingIds = Array.from(
      new Set([...platformMatches.map((r) => r.userId), ...factoryMatches.map((r) => r.userId)])
    );
    if (matchingIds.length === 0) {
      const [statsRow] = await db
        .select({
          totalUsers: count(),
          activeUsers: sql<number>`count(*) filter (where ${users.status} = 'active')`,
          pendingApproval: sql<number>`count(*) filter (where ${users.status} = 'pending')`,
          suspendedUsers: sql<number>`count(*) filter (where ${users.status} = 'suspended')`,
          verifiedUsers: sql<number>`count(*) filter (where ${users.emailVerified} = true)`,
        })
        .from(users);
      const [newMonthRow] = await db
        .select({ total: count() })
        .from(users)
        .where(gte(users.createdAt, monthStart));
      return {
        items: [],
        totalCount: 0,
        hasNextPage: false,
        stats: {
          totalUsers: Number(statsRow?.totalUsers ?? 0),
          activeUsers: Number(statsRow?.activeUsers ?? 0),
          pendingApproval: Number(statsRow?.pendingApproval ?? 0),
          newThisMonth: Number(newMonthRow?.total ?? 0),
          suspendedUsers: Number(statsRow?.suspendedUsers ?? 0),
          verifiedUsers: Number(statsRow?.verifiedUsers ?? 0),
        },
      };
    }
    conditions.push(inArray(users.id, matchingIds));
  }

  const orderByClause = (() => {
    switch (params?.sort) {
      case "oldest":
        return asc(users.createdAt);
      case "name_asc":
        return asc(users.displayName);
      case "name_desc":
        return desc(users.displayName);
      case "newest":
      default:
        return desc(users.createdAt);
    }
  })();

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const [rows, countRows, statsRows, newMonthRows] = await Promise.all([
    db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        status: users.status,
        emailVerified: users.emailVerified,
        twoFactorEnabled: users.twoFactorEnabled,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(whereClause)
      .orderBy(orderByClause)
      .limit(pageSize + 1)
      .offset((page - 1) * pageSize),
    db.select({ total: count() }).from(users).where(whereClause),
    db
      .select({
        totalUsers: count(),
        activeUsers: sql<number>`count(*) filter (where ${users.status} = 'active')`,
        pendingApproval: sql<number>`count(*) filter (where ${users.status} = 'pending')`,
        suspendedUsers: sql<number>`count(*) filter (where ${users.status} = 'suspended')`,
        verifiedUsers: sql<number>`count(*) filter (where ${users.emailVerified} = true)`,
      })
      .from(users),
    db.select({ total: count() }).from(users).where(gte(users.createdAt, monthStart)),
  ]);

  const pageRows = rows.slice(0, pageSize);
  const userIds = pageRows.map((u) => u.id);

  const rolesByUser = new Map<string, Set<string>>();
  if (userIds.length > 0) {
    const [platformRoleRows, factoryRoleRows] = await Promise.all([
      db
        .select({ userId: userPlatformRoles.userId, roleCode: roles.code })
        .from(userPlatformRoles)
        .innerJoin(roles, eq(userPlatformRoles.roleId, roles.id))
        .where(inArray(userPlatformRoles.userId, userIds)),
      db
        .select({
          userId: organizationMemberships.userId,
          roleCode: roles.code,
          employmentStatus: factoryEmployees.employmentStatus,
        })
        .from(organizationMemberships)
        .innerJoin(organizations, eq(organizationMemberships.organizationId, organizations.id))
        .innerJoin(factoryEmployees, eq(factoryEmployees.membershipId, organizationMemberships.id))
        .innerJoin(membershipRoles, eq(membershipRoles.membershipId, organizationMemberships.id))
        .innerJoin(roles, eq(membershipRoles.roleId, roles.id))
        .where(
          and(
            inArray(organizationMemberships.userId, userIds),
            eq(organizations.organizationType, "packntry_internal"),
            eq(organizationMemberships.status, "active"),
            eq(factoryEmployees.employmentStatus, "active")
          )
        ),
    ]);

    for (const r of platformRoleRows) {
      const set = rolesByUser.get(r.userId) ?? new Set<string>();
      set.add(r.roleCode);
      rolesByUser.set(r.userId, set);
    }
    for (const r of factoryRoleRows) {
      const set = rolesByUser.get(r.userId) ?? new Set<string>();
      set.add(r.roleCode);
      rolesByUser.set(r.userId, set);
    }
  }

  const s = statsRows[0];
  return {
    items: pageRows.map((u) => ({
      ...u,
      roles: Array.from(rolesByUser.get(u.id) ?? []),
    })),
    totalCount: Number(countRows[0]?.total ?? 0),
    hasNextPage: rows.length > pageSize,
    stats: {
      totalUsers: Number(s?.totalUsers ?? 0),
      activeUsers: Number(s?.activeUsers ?? 0),
      pendingApproval: Number(s?.pendingApproval ?? 0),
      newThisMonth: Number(newMonthRows[0]?.total ?? 0),
      suspendedUsers: Number(s?.suspendedUsers ?? 0),
      verifiedUsers: Number(s?.verifiedUsers ?? 0),
    },
  };
}

export async function getPlatformUserDetail(userId: string) {
  await requireSuperAdminWithMfa();
  const db = getDb();
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      status: users.status,
      emailVerified: users.emailVerified,
      twoFactorEnabled: users.twoFactorEnabled,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) throw new NotFoundError("User not found.");

  const [memberships, platformRoles, activeSessions] = await Promise.all([
    db
      .select({
        id: organizationMemberships.id,
        organizationName: organizations.name,
        organizationType: organizations.organizationType,
        status: organizationMemberships.status,
      })
      .from(organizationMemberships)
      .innerJoin(organizations, eq(organizationMemberships.organizationId, organizations.id))
      .where(eq(organizationMemberships.userId, userId)),
    db
      .select({ code: roles.code, name: roles.name })
      .from(userPlatformRoles)
      .innerJoin(roles, eq(userPlatformRoles.roleId, roles.id))
      .where(eq(userPlatformRoles.userId, userId)),
    db
      .select({ id: sessions.id, expiresAt: sessions.expiresAt, createdAt: sessions.createdAt })
      .from(sessions)
      .where(eq(sessions.userId, userId)),
  ]);

  return { user, memberships, platformRoles, activeSessions };
}

export async function updateUserStatus(input: z.infer<typeof userStatusMutationSchema>) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();

  await withTransaction(
    async (tx) => {
      if (input.status === "suspended") {
        // Protect final active Super Admin from accidental suspension
        const superAdmins = await tx
          .select({ userId: userPlatformRoles.userId })
          .from(userPlatformRoles)
          .innerJoin(roles, eq(userPlatformRoles.roleId, roles.id))
          .innerJoin(users, eq(userPlatformRoles.userId, users.id))
          .where(and(eq(roles.code, ROLE_CODES.SUPER_ADMIN), eq(users.status, "active")));

        if (superAdmins.length <= 1 && superAdmins.some((a) => a.userId === input.userId)) {
          throw new ValidationError("Cannot suspend the final active Super Admin account.");
        }
      }

      await tx.update(users).set({ status: input.status }).where(eq(users.id, input.userId));
      if (input.status === "suspended") {
        await tx.delete(sessions).where(eq(sessions.userId, input.userId));
      }
    },
    { db }
  );

  await recordSecurityEvent({
    eventType: input.status === "suspended" ? "admin.user.suspended" : "admin.user.reactivated",
    actorUserId: actor.userId,
    targetId: input.userId,
    outcome: "success",
    metadata: input.reason ? { reason: input.reason } : undefined,
  });
}

export async function revokeUserSession(sessionId: string) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  await db.delete(sessions).where(eq(sessions.id, sessionId));
  await recordSecurityEvent({
    eventType: "admin.session.revoked",
    actorUserId: actor.userId,
    targetId: sessionId,
    outcome: "success",
  });
}

export async function revokeAllUserSessions(userId: string, reason?: string) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  const deleted = await db
    .delete(sessions)
    .where(eq(sessions.userId, userId))
    .returning({ id: sessions.id });
  await recordSecurityEvent({
    eventType: "admin.user.sessions_revoked",
    actorUserId: actor.userId,
    targetId: userId,
    outcome: "success",
    metadata: { count: deleted.length, ...(reason ? { reason } : {}) },
  });
  return { revokedCount: deleted.length };
}

export async function updatePlatformUserProfile(input: {
  userId: string;
  displayName?: string;
  email?: string;
  status?: "active" | "suspended" | "pending" | "deactivated";
  emailVerified?: boolean;
  reason?: string;
}) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();

  const [existing] = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      status: users.status,
      emailVerified: users.emailVerified,
    })
    .from(users)
    .where(eq(users.id, input.userId))
    .limit(1);

  if (!existing) throw new NotFoundError("User not found.");

  if (input.email && input.email.toLowerCase() !== existing.email.toLowerCase()) {
    const [dup] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, input.email.toLowerCase()), ne(users.id, input.userId)))
      .limit(1);
    if (dup) throw new ValidationError("Another account already uses this email address.");
  }

  if (input.status && input.status !== "active" && input.status !== existing.status) {
    const superAdmins = await db
      .select({ userId: userPlatformRoles.userId })
      .from(userPlatformRoles)
      .innerJoin(roles, eq(userPlatformRoles.roleId, roles.id))
      .innerJoin(users, eq(userPlatformRoles.userId, users.id))
      .where(and(eq(roles.code, ROLE_CODES.SUPER_ADMIN), eq(users.status, "active")));
    if (superAdmins.length <= 1 && superAdmins.some((a) => a.userId === input.userId)) {
      throw new ValidationError("Cannot deactivate or suspend the final active Super Admin.");
    }
  }

  const updates: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
  if (input.displayName !== undefined) updates.displayName = input.displayName.trim() || null;
  if (input.email !== undefined) updates.email = input.email.trim().toLowerCase();
  if (input.status !== undefined) updates.status = input.status;
  if (input.emailVerified !== undefined) updates.emailVerified = input.emailVerified;

  await db.update(users).set(updates).where(eq(users.id, input.userId));
  if (input.status === "suspended" || input.status === "deactivated") {
    await db.delete(sessions).where(eq(sessions.userId, input.userId));
  }

  await recordSecurityEvent({
    eventType: "admin.user.updated",
    actorUserId: actor.userId,
    targetId: input.userId,
    outcome: "success",
    metadata: {
      changedFields: Object.keys(updates).filter((k) => k !== "updatedAt"),
      ...(input.reason ? { reason: input.reason } : {}),
    },
  });
}

export async function listAdministrators() {
  if (!hasDb()) return [];
  const db = getDb();
  return db
    .select({
      userId: users.id,
      email: users.email,
      displayName: users.displayName,
      status: users.status,
      twoFactorEnabled: users.twoFactorEnabled,
      roleCode: roles.code,
      roleName: roles.name,
    })
    .from(userPlatformRoles)
    .innerJoin(users, eq(userPlatformRoles.userId, users.id))
    .innerJoin(roles, eq(userPlatformRoles.roleId, roles.id))
    .where(
      and(
        eq(roles.scope, "platform"),
        inArray(roles.code, [ROLE_CODES.SUPER_ADMIN, ROLE_CODES.PLATFORM_ADMIN])
      )
    )
    .orderBy(roles.code, users.email);
}

export async function listRolesAndPermissions() {
  if (!hasDb()) return { roles: [], permissions: [] };
  const db = getDb();
  const [roleRows, permRows, mappings] = await Promise.all([
    db.select().from(roles).orderBy(roles.scope, roles.code),
    db.select().from(permissions).orderBy(permissions.code),
    db.select().from(rolePermissions),
  ]);

  const mapped = roleRows.map((r) => ({
    ...r,
    permissionCount: mappings.filter((m) => m.roleId === r.id).length,
  }));
  return { roles: mapped, permissions: permRows };
}

export async function listOrganizations(limit = 50) {
  if (!hasDb()) return [];
  const db = getDb();
  return db.select().from(organizations).orderBy(desc(organizations.createdAt)).limit(limit);
}

export async function updateOrganizationStatus(
  input: z.infer<typeof organizationStatusMutationSchema>
) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  await db
    .update(organizations)
    .set({ status: input.status })
    .where(eq(organizations.id, input.organizationId));
  await recordSecurityEvent({
    eventType: "admin.organization.status_updated",
    actorUserId: actor.userId,
    organizationId: input.organizationId,
    targetId: input.organizationId,
    outcome: "success",
    metadata: { status: input.status },
  });
}

export async function listCmsPages() {
  if (!hasDb()) return [];
  const db = getDb();
  return db.select().from(cmsPages).orderBy(cmsPages.slug);
}

export async function upsertCmsPage(input: z.infer<typeof cmsPageMutationSchema>) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  const publishedAt = input.status === "published" ? new Date() : null;

  await db
    .insert(cmsPages)
    .values({
      slug: input.slug,
      title: input.title,
      summary: input.summary ?? null,
      sections: input.sections,
      seoTitle: input.seoTitle ?? null,
      seoDescription: input.seoDescription ?? null,
      status: input.status,
      publishedAt,
    })
    .onConflictDoUpdate({
      target: cmsPages.slug,
      set: {
        title: input.title,
        summary: input.summary ?? null,
        sections: input.sections,
        seoTitle: input.seoTitle ?? null,
        seoDescription: input.seoDescription ?? null,
        status: input.status,
        publishedAt,
      },
    });

  await recordSecurityEvent({
    eventType: input.status === "published" ? "cms.page.published" : "cms.page.saved",
    actorUserId: actor.userId,
    targetId: input.slug,
    outcome: "success",
  });

  revalidatePath("/");
  revalidatePath(`/${input.slug}`);
}

export async function listAdminCategories() {
  if (!hasDb()) return [];
  const db = getDb();
  return db.select().from(publicCategories).orderBy(publicCategories.displayOrder);
}

export async function listAdminProducts() {
  if (!hasDb()) return [];
  const db = getDb();
  return db.select().from(publicProducts).orderBy(desc(publicProducts.updatedAt)).limit(50);
}

export async function upsertPublicCategory(input: z.infer<typeof categoryMutationSchema>) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  await db
    .insert(publicCategories)
    .values({
      slug: input.slug,
      name: input.name,
      description: input.description ?? null,
      displayOrder: input.displayOrder,
      status: input.status,
    })
    .onConflictDoUpdate({
      target: publicCategories.slug,
      set: {
        name: input.name,
        description: input.description ?? null,
        displayOrder: input.displayOrder,
        status: input.status,
      },
    });

  await recordSecurityEvent({
    eventType: "catalog.category.saved",
    actorUserId: actor.userId,
    targetId: input.slug,
    outcome: "success",
  });
  revalidatePath("/");
  revalidatePath("/products");
}

export async function upsertPublicProduct(input: z.infer<typeof productPublicationMutationSchema>) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  const publishedAt = input.status === "published" ? new Date() : null;
  const price = input.publicPriceInr && input.publicPriceInr !== "" ? input.publicPriceInr : null;

  await db
    .insert(publicProducts)
    .values({
      categoryId: input.categoryId,
      slug: input.slug,
      name: input.name,
      shortDescription: input.shortDescription,
      description: input.description,
      materialInfo: input.materialInfo ?? null,
      packagingInfo: input.packagingInfo ?? null,
      publicPriceInr: price,
      displayOrder: input.displayOrder,
      status: input.status,
      publishedAt,
    })
    .onConflictDoUpdate({
      target: publicProducts.slug,
      set: {
        categoryId: input.categoryId,
        name: input.name,
        shortDescription: input.shortDescription,
        description: input.description,
        materialInfo: input.materialInfo ?? null,
        packagingInfo: input.packagingInfo ?? null,
        publicPriceInr: price,
        displayOrder: input.displayOrder,
        status: input.status,
        publishedAt,
      },
    });

  await recordSecurityEvent({
    eventType: "catalog.product.saved",
    actorUserId: actor.userId,
    targetId: input.slug,
    outcome: "success",
  });
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath(`/products/${input.slug}`);
}

export async function listAdminEnquiries(statusFilter?: string) {
  if (!hasDb()) return [];
  const db = getDb();
  return db
    .select()
    .from(publicEnquiries)
    .where(
      statusFilter
        ? eq(publicEnquiries.status, statusFilter as "new" | "in_review" | "responded" | "closed")
        : undefined
    )
    .orderBy(desc(publicEnquiries.createdAt))
    .limit(50);
}

export async function updateEnquiryStatus(input: z.infer<typeof enquiryStatusUpdateSchema>) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();

  await withTransaction(
    async (tx) => {
      const [current] = await tx
        .select({ id: publicEnquiries.id, status: publicEnquiries.status })
        .from(publicEnquiries)
        .where(eq(publicEnquiries.id, input.enquiryId))
        .limit(1);

      if (!current) throw new NotFoundError("Enquiry not found.");
      if (!isValidEnquiryTransition(current.status, input.toStatus)) {
        throw new ValidationError(
          `Invalid enquiry status transition from ${current.status} to ${input.toStatus}.`
        );
      }

      await tx
        .update(publicEnquiries)
        .set({ status: input.toStatus })
        .where(eq(publicEnquiries.id, input.enquiryId));

      await tx.insert(enquiryStatusHistory).values({
        enquiryId: input.enquiryId,
        fromStatus: current.status,
        toStatus: input.toStatus,
        changedBy: actor.userId,
      });
    },
    { db }
  );

  await recordSecurityEvent({
    eventType: "admin.enquiry.status_updated",
    actorUserId: actor.userId,
    targetId: input.enquiryId,
    outcome: "success",
    metadata: { toStatus: input.toStatus },
  });
}

export async function addEnquiryNote(input: z.infer<typeof enquiryNoteSchema>) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  await db.insert(enquiryNotes).values({
    enquiryId: input.enquiryId,
    authorUserId: actor.userId,
    note: input.note,
  });
}

export async function listDistributorApplications(statusFilter?: string) {
  if (!hasDb()) return [];
  const db = getDb();
  return db
    .select()
    .from(distributorApplications)
    .where(
      statusFilter
        ? eq(
            distributorApplications.status,
            statusFilter as "pending_review" | "under_review" | "approved" | "rejected"
          )
        : undefined
    )
    .orderBy(desc(distributorApplications.createdAt))
    .limit(50);
}

export async function reviewDistributorApplication(input: z.infer<typeof distributorReviewSchema>) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();

  await withTransaction(
    async (tx) => {
      const [current] = await tx
        .select({ id: distributorApplications.id, status: distributorApplications.status })
        .from(distributorApplications)
        .where(eq(distributorApplications.id, input.applicationId))
        .limit(1);

      if (!current) throw new NotFoundError("Distributor application not found.");
      if (!isValidDistributorTransition(current.status, input.toStatus)) {
        throw new ValidationError(
          `Invalid distributor review transition from ${current.status} to ${input.toStatus}.`
        );
      }

      await tx
        .update(distributorApplications)
        .set({ status: input.toStatus })
        .where(eq(distributorApplications.id, input.applicationId));

      await tx.insert(distributorReviewHistory).values({
        applicationId: input.applicationId,
        fromStatus: current.status,
        toStatus: input.toStatus,
        notes: input.notes ?? null,
        reviewedBy: actor.userId,
      });
    },
    { db }
  );

  await recordSecurityEvent({
    eventType: "admin.distributor.reviewed",
    actorUserId: actor.userId,
    targetId: input.applicationId,
    outcome: "success",
    metadata: { toStatus: input.toStatus },
  });
}

export async function listSoftwareProducts() {
  if (!hasDb()) return [];
  const db = getDb();
  return db.select().from(softwareProducts).orderBy(softwareProducts.name);
}

export async function upsertSoftwareProduct(input: z.infer<typeof softwareProductMutationSchema>) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  await db
    .insert(softwareProducts)
    .values({
      slug: input.slug,
      name: input.name,
      description: input.description,
      supportEmail: input.supportEmail || null,
      availabilityStatus: input.availabilityStatus,
      publicationStatus: input.publicationStatus,
    })
    .onConflictDoUpdate({
      target: softwareProducts.slug,
      set: {
        name: input.name,
        description: input.description,
        supportEmail: input.supportEmail || null,
        availabilityStatus: input.availabilityStatus,
        publicationStatus: input.publicationStatus,
      },
    });
  await recordSecurityEvent({
    eventType: "saas.product.saved",
    actorUserId: actor.userId,
    targetId: input.slug,
    outcome: "success",
  });
}

export async function listSaasPlans() {
  if (!hasDb()) return [];
  const db = getDb();
  return db.select().from(saasPlans).orderBy(saasPlans.displayOrder);
}

export async function upsertSaasPlan(input: z.infer<typeof saasPlanMutationSchema>) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  const price = input.priceInr && input.priceInr !== "" ? input.priceInr : null;
  await db
    .insert(saasPlans)
    .values({
      productId: input.productId,
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      billingInterval: input.billingInterval,
      priceInr: price,
      trialDays: input.trialDays,
      status: input.status,
    })
    .onConflictDoUpdate({
      target: saasPlans.code,
      set: {
        name: input.name,
        description: input.description ?? null,
        billingInterval: input.billingInterval,
        priceInr: price,
        trialDays: input.trialDays,
        status: input.status,
      },
    });
  await recordSecurityEvent({
    eventType: "saas.plan.saved",
    actorUserId: actor.userId,
    targetId: input.code,
    outcome: "success",
  });
}

export async function listSaasCoupons() {
  if (!hasDb()) return [];
  const db = getDb();
  return db.select().from(saasCoupons).orderBy(desc(saasCoupons.createdAt));
}

export async function upsertSaasCoupon(input: z.infer<typeof saasCouponMutationSchema>) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  const normalized = input.code.trim().toUpperCase();
  await db
    .insert(saasCoupons)
    .values({
      codeNormalized: normalized,
      productId: input.productId || null,
      discountType: input.discountType,
      discountValue: input.discountValue,
      maxUses: input.maxUses ?? null,
      status: input.status,
    })
    .onConflictDoUpdate({
      target: saasCoupons.codeNormalized,
      set: {
        productId: input.productId || null,
        discountType: input.discountType,
        discountValue: input.discountValue,
        maxUses: input.maxUses ?? null,
        status: input.status,
      },
    });
  await recordSecurityEvent({
    eventType: "saas.coupon.saved",
    actorUserId: actor.userId,
    targetId: normalized,
    outcome: "success",
  });
}

export async function listIntegrationConfigs() {
  if (!hasDb()) return [];
  const db = getDb();
  return db.select().from(integrationConfigs).orderBy(integrationConfigs.integrationKey);
}

export async function upsertIntegrationConfig(
  input: z.infer<typeof integrationConfigMutationSchema>
) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  await db
    .insert(integrationConfigs)
    .values({
      integrationKey: input.integrationKey,
      displayName: input.displayName,
      category: input.category,
      status: input.status,
      updatedBy: actor.userId,
    })
    .onConflictDoUpdate({
      target: integrationConfigs.integrationKey,
      set: {
        displayName: input.displayName,
        category: input.category,
        status: input.status,
        updatedBy: actor.userId,
      },
    });
  await recordSecurityEvent({
    eventType: "admin.integration.updated",
    actorUserId: actor.userId,
    targetId: input.integrationKey,
    outcome: "success",
    metadata: { status: input.status },
  });
}

export async function listAuditLogs(params?: {
  outcome?: string;
  page?: number;
  pageSize?: number;
}) {
  if (!hasDb()) return { items: [], hasNextPage: false };
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params?.pageSize ?? 25));
  const db = getDb();

  const rows = await db
    .select()
    .from(securityEvents)
    .where(
      params?.outcome
        ? eq(securityEvents.outcome, params.outcome as "success" | "failure" | "denied")
        : undefined
    )
    .orderBy(desc(securityEvents.createdAt))
    .limit(pageSize + 1)
    .offset((page - 1) * pageSize);

  return { items: rows.slice(0, pageSize), hasNextPage: rows.length > pageSize };
}

export async function getSecurityCenterSnapshot() {
  if (!hasDb()) {
    return { configured: false, suspendedUsers: [], activeSessions: [], recentFailures: [] };
  }
  const db = getDb();
  const [suspendedUsers, activeSessions, recentFailures] = await Promise.all([
    db
      .select({ id: users.id, email: users.email, status: users.status })
      .from(users)
      .where(eq(users.status, "suspended"))
      .limit(20),
    db
      .select({ id: sessions.id, userId: sessions.userId, expiresAt: sessions.expiresAt })
      .from(sessions)
      .orderBy(desc(sessions.createdAt))
      .limit(20),
    db
      .select({
        id: securityEvents.id,
        eventType: securityEvents.eventType,
        outcome: securityEvents.outcome,
        createdAt: securityEvents.createdAt,
      })
      .from(securityEvents)
      .where(eq(securityEvents.outcome, "failure"))
      .orderBy(desc(securityEvents.createdAt))
      .limit(20),
  ]);
  return { configured: true, suspendedUsers, activeSessions, recentFailures };
}

export async function getSystemHealthSnapshot() {
  const env = getServerEnv();
  const dbHealth = await checkDatabaseHealth();
  const poolMetrics = getPoolMetricsSnapshot();
  return {
    environment: env.NODE_ENV,
    database: dbHealth,
    poolMetrics,
    emailProvider: env.EMAIL_PROVIDER,
  };
}

export async function getPlatformSettings() {
  if (!hasDb()) return null;
  const db = getDb();
  const [row] = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, "company_contact"))
    .limit(1);
  return row ?? null;
}

export async function upsertPlatformSettings(
  input: z.infer<typeof platformSettingsMutationSchema>
) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  const value = {
    email: input.email || null,
    phone: input.phone || null,
    address: input.address || null,
  };

  await db
    .insert(siteSettings)
    .values({
      key: "company_contact",
      value,
      status: input.status,
    })
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: {
        value,
        status: input.status,
      },
    });

  await recordSecurityEvent({
    eventType: "admin.settings.updated",
    actorUserId: actor.userId,
    targetId: "company_contact",
    outcome: "success",
  });
  revalidatePath("/contact");
  revalidatePath("/");
}

export async function upsertMeraVyaparPromotion(
  input: z.infer<typeof meraVyaparPromoMutationSchema>
) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  const value = {
    isVisible: input.isVisible,
    showOnCustomerDashboard: input.showOnCustomerDashboard,
    placement: input.placement,
    badgeText: input.badgeText,
    headline: input.headline,
    description: input.description,
    disclaimer: input.disclaimer,
    imageUrl: input.imageUrl,
    registerCtaLabel: input.registerCtaLabel,
    registerUrl: input.registerUrl,
    accessCtaLabel: input.accessCtaLabel,
    accessUrl: input.accessUrl,
  };

  await db
    .insert(siteSettings)
    .values({
      key: "mera_vyapar_promotion",
      value,
      status: input.status,
    })
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: {
        value,
        status: input.status,
        updatedAt: new Date(),
      },
    });

  await recordSecurityEvent({
    eventType: "admin.cms.mera_vyapar_updated",
    actorUserId: actor.userId,
    targetId: "mera_vyapar_promotion",
    outcome: "success",
  });
  revalidatePath("/");
  revalidatePath("/business-software");
  revalidatePath("/customer");
  revalidatePath("/su/website");
}
