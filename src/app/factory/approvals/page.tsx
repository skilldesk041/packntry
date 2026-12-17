import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/Feedback";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listFactoryApprovals } from "@/modules/manufacturing/factory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Approvals — Factory Portal",
  robots: { index: false, follow: false },
};

async function ApprovalsContent({ organizationId }: { organizationId: string }) {
  const approvals = await listFactoryApprovals(organizationId);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Approval Requests</CardTitle>
      </CardHeader>
      <CardContent>
        {approvals.length === 0 ? (
          <EmptyState
            title="No Approval Requests"
            description="Approval requests submitted across factory workflows will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Summary</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {approvals.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{a.requestType}</td>
                    <td className="py-2.5 pr-4">{a.summary}</td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge
                        status={
                          a.status === "approved"
                            ? "approved"
                            : a.status === "rejected"
                              ? "rejected"
                              : "pending"
                        }
                        label={a.status}
                      />
                    </td>
                    <td className="py-2.5">
                      <Link
                        href={`/factory/approvals/${a.id}`}
                        className="text-brand-primary hover:underline"
                      >
                        Review →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function FactoryApprovalsPage() {
  return (
    <FactoryShell
      pageTitle="Approvals"
      requiredPermission={PERMISSION_CODES.FACTORY_APPROVALS_READ}
    >
      {(ctx) => <ApprovalsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
