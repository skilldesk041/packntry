import type { Metadata } from "next";
import { InlineAlert } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Payments — Super Admin",
  robots: { index: false, follow: false },
};

export default function SuperAdminPaymentsPage() {
  return (
    <SuperAdminShell pageTitle="Payments">
      <Card>
        <CardHeader>
          <CardTitle>Payment Monitoring</CardTitle>
        </CardHeader>
        <CardContent>
          <InlineAlert variant="info" title="Payment Gateway Not Yet Integrated">
            Verified payment gateway and webhook processing are scheduled for Phase 16. No payment
            transactions exist yet.
          </InlineAlert>
        </CardContent>
      </Card>
    </SuperAdminShell>
  );
}
