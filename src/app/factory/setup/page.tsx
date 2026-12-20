import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { getOperationalReadiness } from "@/modules/manufacturing/onboarding-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

const ONBOARDING_LINKS = [
  {
    href: "/factory/attendance",
    label: "Attendance & Shifts",
    desc: "Shift assignments, check-in/out & overtime",
  },
  {
    href: "/factory/imports",
    label: "Excel / CSV Bulk Import",
    desc: "Templates, dry-run validation & idempotent import",
  },
  {
    href: "/factory/opening-balances",
    label: "Opening Stock & Finance",
    desc: "Opening inventory & balanced GL balances",
  },
  {
    href: "/factory/training",
    label: "Staff Training & Help",
    desc: "Role checklists, SOPs & training mode",
  },
];

export default async function FactorySetupPage() {
  return (
    <FactoryShell
      pageTitle="Factory Setup & Operational Readiness"
      breadcrumbs={[{ label: "Factory Portal", href: "/factory" }, { label: "Setup & Readiness" }]}
      requiredPermission={PERMISSION_CODES.FACTORY_DASHBOARD_READ}
    >
      {async (ctx) => {
        const readiness = await getOperationalReadiness(ctx.organizationId);
        return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {ONBOARDING_LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/50"
                >
                  <p className="font-semibold text-foreground">{l.label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{l.desc}</p>
                </Link>
              ))}
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-foreground">
                    Verified Business Configuration Progress: {readiness.summary.completionPercent}%
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Required steps completed: {readiness.summary.completedRequiredSteps} /{" "}
                    {readiness.summary.requiredSteps}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    readiness.summary.operationallyReady
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {readiness.summary.operationallyReady
                    ? "Operationally Ready"
                    : "Mandatory Setup Incomplete"}
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {readiness.items.map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm hover:bg-muted/30"
                  >
                    <div>
                      <p className="font-medium text-foreground">{item.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.required ? "Required" : "Optional"} · {item.count} records
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        item.completed ? "text-emerald-700" : "text-amber-700"
                      }`}
                    >
                      {item.completed ? "Ready" : "Setup →"}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
