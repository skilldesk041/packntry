import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { listSuppliers } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function SuppliersListPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  return (
    <FactoryShell
      pageTitle="Suppliers"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Suppliers" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_SUPPLIERS_READ}
    >
      {(ctx) => (
        <SuppliersListContent organizationId={ctx.organizationId} searchParams={searchParams} />
      )}
    </FactoryShell>
  );
}

async function SuppliersListContent({
  organizationId,
  searchParams,
}: {
  organizationId: string;
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const params = await searchParams;
  const rows = await listSuppliers(organizationId, params);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form className="flex flex-wrap gap-2">
          <input
            name="search"
            defaultValue={params.search ?? ""}
            placeholder="Search name, code, GSTIN..."
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm"
          />
          <select
            name="status"
            defaultValue={params.status ?? "all"}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="active">Active</option>
            <option value="on_hold">On Hold</option>
          </select>
          <button
            type="submit"
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm font-medium hover:bg-muted"
          >
            Filter
          </button>
        </form>
        <Link
          href="/factory/purchase/suppliers/new"
          className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-white hover:bg-primary/90"
        >
          Add Supplier
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Legal Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">GSTIN</th>
              <th className="px-4 py-3">Terms</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No suppliers registered yet.
                </td>
              </tr>
            ) : (
              rows.map((s) => (
                <tr key={s.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-mono text-xs">{s.supplierCode}</td>
                  <td className="px-4 py-3 font-medium">
                    <Link
                      href={`/factory/purchase/suppliers/${s.id}`}
                      className="text-primary hover:underline"
                    >
                      {s.legalName}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs capitalize">
                    {s.supplierCategory.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{s.gstin || "—"}</td>
                  <td className="px-4 py-3 text-xs uppercase">
                    {s.paymentTerm.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3">
                    <CrmStatusPill status={s.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
