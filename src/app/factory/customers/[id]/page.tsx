import Link from "next/link";
import { notFound } from "next/navigation";
import { KeyValueList } from "@/components/data-display/DetailView";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getCustomerDetail } from "@/modules/manufacturing/crm-service";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

async function CustomerDetailContent({
  ctx,
  paramsPromise,
}: {
  ctx: FactoryContext;
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  const detail = await getCustomerDetail(ctx, id);
  if (!detail) notFound();

  const { customer, contacts, addresses, followUps, communications, pricingAgreements } = detail;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-foreground">
            {customer.businessName || customer.name}
          </h2>
          <p className="text-xs text-muted-foreground">
            Customer Code: {customer.customerCode} • Type: {customer.customerType}
          </p>
        </div>
        <Link href="/factory/customers">
          <Button variant="outline" size="sm">
            Back to Customers
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Profile Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <CrmStatusPill status={customer.status} />
            <KeyValueList
              items={[
                { label: "Customer Name", value: customer.name },
                { label: "Primary Contact", value: customer.primaryContactName || "—" },
                { label: "Mobile", value: customer.mobile || "—" },
                { label: "Email", value: customer.email || "—" },
                {
                  label: "GST Status",
                  value: `${customer.gstStatus} (${customer.gstVerificationStatus})`,
                },
                ...(customer.gstin ? [{ label: "GSTIN", value: customer.gstin }] : []),
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Commercial &amp; Credit Policy</CardTitle>
          </CardHeader>
          <CardContent>
            <KeyValueList
              items={[
                { label: "Payment Terms", value: customer.paymentTerms },
                { label: "Pricing Category", value: customer.pricingCategory },
                { label: "Credit Status", value: customer.creditStatus },
                {
                  label: "Approved Credit Limit",
                  value:
                    customer.approvedCreditLimit !== null
                      ? `INR ${customer.approvedCreditLimit}`
                      : "Restricted",
                },
                {
                  label: "Financial Exposure",
                  value: "Unavailable (awaiting sales & accounting ledger)",
                },
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Summary Counts</CardTitle>
          </CardHeader>
          <CardContent>
            <KeyValueList
              items={[
                { label: "Contacts", value: String(contacts.length) },
                { label: "Addresses", value: String(addresses.length) },
                { label: "Follow-ups", value: String(followUps.length) },
                { label: "Communications", value: String(communications.length) },
                { label: "Pricing Agreements", value: String(pricingAgreements.length) },
              ]}
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Addresses</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {addresses.length === 0 ? (
              <p className="text-sm text-muted-foreground">No addresses recorded yet.</p>
            ) : (
              addresses.map((addr) => (
                <div key={addr.id} className="rounded-md border border-border p-3 text-sm">
                  <p className="font-semibold text-foreground">{addr.label || addr.addressType}</p>
                  <p className="text-muted-foreground">
                    {addr.line1}, {addr.city}, {addr.state} — {addr.pinCode}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Communications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {communications.length === 0 ? (
              <p className="text-sm text-muted-foreground">No communication logs yet.</p>
            ) : (
              communications.map((c) => (
                <div key={c.id} className="rounded-md border border-border p-3 text-sm">
                  <p className="font-semibold text-foreground">
                    {c.channel} ({c.direction})
                  </p>
                  <p className="text-muted-foreground">{c.summary}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function FactoryCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <FactoryShell
      pageTitle="Customer Profile"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Customers", href: "/factory/customers" },
        { label: "Profile" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_CUSTOMERS_READ}
    >
      {(ctx) => <CustomerDetailContent ctx={ctx} paramsPromise={params} />}
    </FactoryShell>
  );
}
