import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { getOperationalReadiness } from "@/modules/manufacturing/onboarding-service";
import { getDb } from "@/server/db/client";
import { organizations } from "@/server/db/schema";

export const metadata: Metadata = {
  title: "Business Setup Center — Super Admin",
  robots: { index: false, follow: false },
};

async function SetupCenterContent() {
  const db = getDb();
  const [firstFactory] = await db
    .select({ id: organizations.id, name: organizations.name })
    .from(organizations)
    .where(eq(organizations.organizationType, "packntry_internal"))
    .limit(1);

  if (!firstFactory) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6 text-sm text-muted-foreground">
        No manufacturer organization provisioned yet. Create an organization under{" "}
        <Link href="/su/organizations" className="text-primary underline">
          Organizations
        </Link>{" "}
        to begin factory onboarding.
      </div>
    );
  }

  const readiness = await getOperationalReadiness(firstFactory.id);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs font-medium text-muted-foreground">Target Organization</p>
          <p className="mt-1 text-lg font-bold text-foreground">{firstFactory.name}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs font-medium text-muted-foreground">Setup Progress</p>
          <p className="mt-1 text-2xl font-bold text-primary">
            {readiness.summary.completionPercent}%
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {readiness.summary.completedSteps} / {readiness.summary.totalSteps} steps configured
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs font-medium text-muted-foreground">Required Milestones</p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            {readiness.summary.completedRequiredSteps} / {readiness.summary.requiredSteps}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs font-medium text-muted-foreground">Operational Status</p>
          <p
            className={`mt-1 text-lg font-bold ${
              readiness.summary.operationallyReady ? "text-emerald-700" : "text-amber-700"
            }`}
          >
            {readiness.summary.operationallyReady
              ? "Ready for Operations"
              : "Configuration Pending"}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Configuration Module</th>
              <th className="px-4 py-3">Requirement</th>
              <th className="px-4 py-3 text-right">Verified DB Records</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {readiness.items.map((item) => (
              <tr key={item.key}>
                <td className="px-4 py-2.5 font-medium">{item.label}</td>
                <td className="px-4 py-2.5">
                  {item.required ? "Required" : "Optional / Recommended"}
                </td>
                <td className="px-4 py-2.5 text-right font-mono">{item.count}</td>
                <td className="px-4 py-2.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      item.completed
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {item.completed ? "Completed" : "Pending"}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <Link
                    href={item.href}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Configure →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function SuperAdminSetupCenterPage() {
  return (
    <SuperAdminShell pageTitle="Business Setup Center">
      <Suspense
        fallback={<div className="text-sm text-muted-foreground">Loading setup status...</div>}
      >
        <SetupCenterContent />
      </Suspense>
    </SuperAdminShell>
  );
}
