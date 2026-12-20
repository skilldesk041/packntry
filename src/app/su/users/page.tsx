import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { UsersManagementClient } from "@/components/su/UsersManagementClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { listPlatformUsers } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Users — Super Admin",
  robots: { index: false, follow: false },
};

async function UsersContent() {
  const result = await listPlatformUsers();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Platform Users</CardTitle>
      </CardHeader>
      <CardContent>
        {result.items.length === 0 ? (
          <EmptyState
            title="No Users Found"
            description="Registered platform users will appear here once created in PostgreSQL."
          />
        ) : (
          <UsersManagementClient users={result.items} />
        )}
      </CardContent>
    </Card>
  );
}

export default function SuperAdminUsersPage() {
  return (
    <SuperAdminShell pageTitle="Users">
      <UsersContent />
    </SuperAdminShell>
  );
}
