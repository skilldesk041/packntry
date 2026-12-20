import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { StaffTrainingClient } from "@/components/factory/OnboardingClients";
import { getStaffOnboardingState } from "@/modules/manufacturing/onboarding-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function FactoryTrainingPage() {
  return (
    <FactoryShell
      pageTitle="Guided Staff Onboarding, Training & Help Center"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Setup & Readiness", href: "/factory/setup" },
        { label: "Staff Training" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PORTAL_ACCESS}
    >
      {async (ctx) => {
        const state = await getStaffOnboardingState(ctx);
        return (
          <div className="space-y-6">
            <StaffTrainingClient
              initialDismissed={state.dismissed}
              initialCompletedSteps={state.completedSteps}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-surface p-5 space-y-2 text-sm">
                <h3 className="font-semibold text-foreground">
                  First Business Day Operating Procedure
                </h3>
                <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
                  <li>Confirm Factory Setup Readiness &amp; Opening Balances.</li>
                  <li>Verify raw-material stock and approve BOMs before production orders.</li>
                  <li>Issue retail/wholesale orders through warehouse picking &amp; packing.</li>
                  <li>Verify OTP/POD delivery, GST invoices, and daily financial closing.</li>
                </ol>
              </div>
              <div className="rounded-xl border border-border bg-surface p-5 space-y-2 text-sm">
                <h3 className="font-semibold text-foreground">Training &amp; External Links</h3>
                <p className="text-muted-foreground">
                  Synthetic training exercises never modify production inventory or financial
                  ledgers unless explicitly posted through authorized endpoints.
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link href="/faq" className="text-xs font-semibold text-primary hover:underline">
                    View Help FAQ →
                  </Link>
                  <Link
                    href="/business-software"
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Mera Vyapar (External) →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
