import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function FinanceSettingsPage() {
  return (
    <FactoryShell
      pageTitle="Finance & Domain Boundary Settings"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Settings" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_SETTINGS_MANAGE}
    >
      {async (ctx) => (
        <div className="space-y-4 rounded-xl border border-border bg-surface p-6 text-sm">
          <h2 className="font-semibold text-foreground">Accounting &amp; Domain Policies</h2>
          <p className="text-muted-foreground">
            Organization:{" "}
            <span className="font-medium text-foreground">{ctx.organizationName}</span>
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
            <li>
              Double-entry accounting enforced with PostgreSQL check constraints (`total_debit =
              total_credit`).
            </li>
            <li>
              Seller-of-Record revenue recognition: third-party manufacturer GMV is excluded from
              PacknTry platform revenue; only earned commission is recognized.
            </li>
            <li>
              Mera Vyapar (`https://vyapar.sbci.online/`) remains an independent external platform
              with zero shared financial ledgers or databases.
            </li>
          </ul>
        </div>
      )}
    </FactoryShell>
  );
}
