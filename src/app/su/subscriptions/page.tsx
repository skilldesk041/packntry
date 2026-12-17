import type { Metadata } from "next";
import { InlineAlert } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Subscriptions — Super Admin",
  robots: { index: false, follow: false },
};

export default function SuperAdminSubscriptionsPage() {
  return (
    <SuperAdminShell pageTitle="Subscriptions">
      <Card>
        <CardHeader>
          <CardTitle>SaaS Subscriptions</CardTitle>
        </CardHeader>
        <CardContent>
          <InlineAlert variant="info" title="Phase 16 Integration Pending">
            SaaS subscription lifecycle and workspace provisioning belong to Phase 16. No
            subscription records exist yet.
          </InlineAlert>
        </CardContent>
      </Card>
    </SuperAdminShell>
  );
}
