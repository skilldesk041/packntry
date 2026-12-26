import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Building2, KeyRound, ShieldCheck, User } from "lucide-react";
import { Suspense } from "react";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { UserProfileActions } from "@/components/su/UserProfileActions";
import { getPlatformUserDetail } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "User Profile — Super Admin",
  robots: { index: false, follow: false },
};

async function UserDetailContent({ userId }: { userId: string }) {
  const { user, memberships, platformRoles, activeSessions } = await getPlatformUserDetail(userId);
  const isProtectedAdmin = platformRoles.some(
    (r) => r.code === "super_admin" || r.code === "platform_admin"
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Link
          href="/su/users"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075532] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Users Management</span>
        </Link>
      </div>

      {/* Profile Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#E8F5EC] text-lg font-extrabold text-[#075532]">
            {(user.displayName || user.email).slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-heading text-xl font-bold text-foreground">
              {user.displayName || "Unnamed User"}
            </h1>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">ID: {user.id}</p>
          </div>
        </div>

        <UserProfileActions
          userId={user.id}
          status={user.status}
          isProtectedAdmin={isProtectedAdmin}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Account Overview */}
        <section className="rounded-xl border border-border bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <User className="h-4 w-4 text-[#075532]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-foreground">Account Overview</h2>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Account Status</dt>
              <dd className="mt-0.5 font-semibold capitalize text-foreground">{user.status}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Email Verification</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {user.emailVerified ? "Verified" : "Unverified"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Two-Factor Auth (2FA)</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {user.twoFactorEnabled ? "Enabled" : "Disabled"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Registered On</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {user.createdAt.toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </dd>
            </div>
          </dl>
        </section>

        {/* Platform Roles */}
        <section className="rounded-xl border border-border bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <ShieldCheck className="h-4 w-4 text-[#075532]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-foreground">Platform Roles</h2>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {platformRoles.length === 0 ? (
              <p className="text-xs text-muted-foreground">No platform roles assigned.</p>
            ) : (
              platformRoles.map((r) => (
                <span
                  key={r.code}
                  className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800"
                >
                  {r.name}
                </span>
              ))
            )}
          </div>
        </section>

        {/* Organization Memberships */}
        <section className="rounded-xl border border-border bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Building2 className="h-4 w-4 text-[#075532]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-foreground">Organization Memberships</h2>
          </div>
          {memberships.length === 0 ? (
            <p className="mt-4 text-xs text-muted-foreground">
              No factory or SaaS organization memberships linked to this user.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {memberships.map((m) => (
                <li key={m.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-semibold text-foreground">{m.organizationName}</p>
                    <p className="text-xs capitalize text-muted-foreground">
                      {m.organizationType.replace(/_/g, " ")}
                    </p>
                  </div>
                  <span className="rounded-full bg-muted-surface px-2.5 py-0.5 text-xs font-medium capitalize text-foreground">
                    {m.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Active Sessions */}
        <section className="rounded-xl border border-border bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <KeyRound className="h-4 w-4 text-[#075532]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-foreground">
              Active Sessions ({activeSessions.length})
            </h2>
          </div>
          {activeSessions.length === 0 ? (
            <p className="mt-4 text-xs text-muted-foreground">No active database sessions.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border text-xs">
              {activeSessions.map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2.5">
                  <span className="font-mono text-muted-foreground">{s.id.slice(0, 12)}…</span>
                  <span className="text-muted-foreground">
                    Expires{" "}
                    {s.expiresAt.toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default function SuperAdminUserDetailPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  return (
    <SuperAdminShell pageTitle="User Profile">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted-surface" />}>
        <UserDetailRoute paramsPromise={params} />
      </Suspense>
    </SuperAdminShell>
  );
}

async function UserDetailRoute({ paramsPromise }: { paramsPromise: Promise<{ userId: string }> }) {
  const { userId } = await paramsPromise;
  return <UserDetailContent userId={userId} />;
}
