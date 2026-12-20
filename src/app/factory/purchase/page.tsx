import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { getPurchaseDashboardSummary } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

const PURCHASE_MODULES = [
  {
    href: "/factory/purchase/suppliers",
    label: "Supplier Master",
    desc: "Vendors, GSTIN, contacts & approvals",
  },
  {
    href: "/factory/purchase/materials",
    label: "Materials & Links",
    desc: "Purchasable items & supplier units",
  },
  {
    href: "/factory/purchase/requisitions",
    label: "Requisitions",
    desc: "Departmental material requests",
  },
  { href: "/factory/purchase/rfq", label: "RFQs", desc: "Request for quotation dispatches" },
  { href: "/factory/purchase/quotations", label: "Quotations", desc: "Supplier quotes & validity" },
  { href: "/factory/purchase/comparison", label: "Comparison", desc: "Normalized cost comparison" },
  {
    href: "/factory/purchase/orders",
    label: "Purchase Orders",
    desc: "Create, approve & track POs",
  },
  {
    href: "/factory/purchase/receipts",
    label: "Goods Receipts (GRN)",
    desc: "Inward receipts & rejections",
  },
  {
    href: "/factory/purchase/returns",
    label: "Purchase Returns",
    desc: "Return rejected/damaged goods",
  },
  {
    href: "/factory/purchase/bills",
    label: "Supplier Bills & Match",
    desc: "3-way matching & discrepancies",
  },
  {
    href: "/factory/purchase/approvals",
    label: "Approvals Queue",
    desc: "Pending suppliers, PRs & POs",
  },
  { href: "/factory/purchase/reports", label: "Reports", desc: "Procurement & variance summaries" },
  {
    href: "/factory/purchase/settings",
    label: "Settings",
    desc: "Prefixes & integration contracts",
  },
];

export default function PurchaseDashboardPage() {
  return (
    <FactoryShell
      pageTitle="Purchase & Supplier Management"
      breadcrumbs={[{ label: "Factory", href: "/factory" }, { label: "Purchase" }]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_READ}
    >
      {(ctx) => <PurchaseDashboardContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function PurchaseDashboardContent({ organizationId }: { organizationId: string }) {
  const summary = await getPurchaseDashboardSummary(organizationId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Procurement Overview</h1>
          <p className="text-sm text-muted-foreground">
            Commitments, inward goods receipts, and supplier invoices are tracked separately from
            Phase 11 stock ledgers and Phase 15 accounts payable.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/factory/purchase/suppliers/new"
            className="inline-flex h-9 items-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-foreground hover:bg-muted"
          >
            New Supplier
          </Link>
          <Link
            href="/factory/purchase/orders/new"
            className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-white hover:bg-primary/90"
          >
            New Purchase Order
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total Suppliers"
          value={String(summary.totalSuppliers)}
          sub={`${summary.activeSuppliers} active / approved`}
        />
        <MetricCard
          label="Pending Supplier Approvals"
          value={String(summary.pendingSupplierApprovals)}
          sub="Awaiting review"
        />
        <MetricCard
          label="Open Requisitions"
          value={String(summary.openRequisitions)}
          sub={`${summary.pendingQuotations} active quotations`}
        />
        <MetricCard
          label="POs Awaiting Approval"
          value={String(summary.awaitingApprovalPos)}
          sub={`${summary.openPurchaseOrders} open POs`}
        />
        <MetricCard
          label="Partially Received POs"
          value={String(summary.partiallyReceivedOrders)}
          sub={`${summary.fullyReceivedOrders} fully received`}
        />
        <MetricCard
          label="Overdue Deliveries"
          value={String(summary.overdueDeliveries)}
          sub="Past expected delivery date"
        />
        <MetricCard
          label="Approved PO Commitment"
          value={`INR ${summary.approvedPoCommitmentValue}`}
          sub="Order commitment (not expenditure)"
        />
        <MetricCard
          label="Recorded Supplier Bills"
          value={`INR ${summary.recordedSupplierInvoiceValue}`}
          sub={`${summary.mismatchInvoices} match hold | ${summary.openDiscrepancies} discrepancies`}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {PURCHASE_MODULES.map((mod) => (
          <Link
            key={mod.href}
            href={mod.href}
            className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/50"
          >
            <p className="text-sm font-semibold text-foreground">{mod.label}</p>
            <p className="mt-1 text-xs text-muted-foreground">{mod.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

function MetricCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold text-foreground">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}
