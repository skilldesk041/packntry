import type { Metadata } from "next";
import { Suspense } from "react";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { UsersManagementClient } from "@/components/su/UsersManagementClient";
import { listPlatformUsers } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Users Management — Super Admin",
  robots: { index: false, follow: false },
};

type UsersSearchParams = {
  search?: string;
  status?: string;
  role?: string;
  verified?: string;
  sort?: string;
  page?: string;
  pageSize?: string;
};

async function UsersContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<UsersSearchParams>;
}) {
  const raw = await searchParamsPromise;
  const page = Math.max(1, Number(raw.page ?? 1) || 1);
  const pageSize = [10, 25, 50, 100].includes(Number(raw.pageSize)) ? Number(raw.pageSize) : 10;

  const result = await listPlatformUsers({
    search: raw.search,
    status: raw.status,
    role: raw.role,
    verified: raw.verified,
    sort: raw.sort ?? "newest",
    page,
    pageSize,
  });

  return (
    <UsersManagementClient
      users={result.items.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
      }))}
      totalCount={result.totalCount}
      page={page}
      pageSize={pageSize}
      hasNextPage={result.hasNextPage}
      stats={result.stats}
      search={raw.search ?? ""}
      status={raw.status ?? ""}
      role={raw.role ?? ""}
      sort={raw.sort ?? "newest"}
    />
  );
}

export default function SuperAdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<UsersSearchParams>;
}) {
  return (
    <SuperAdminShell pageTitle="Users">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted-surface" />}>
        <UsersContent searchParamsPromise={searchParams} />
      </Suspense>
    </SuperAdminShell>
  );
}
