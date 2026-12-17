import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { listFactoryRoles } from "@/modules/manufacturing/factory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Roles & Permissions — Factory Portal",
  robots: { index: false, follow: false },
};

async function FactoryRolesContent() {
  const roles = await listFactoryRoles();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Factory Roles</CardTitle>
      </CardHeader>
      <CardContent>
        {roles.length === 0 ? (
          <EmptyState
            title="No Factory Roles Synchronized"
            description="Run scripts/auth/sync-rbac.ts after applying migrations."
          />
        ) : (
          <ul className="divide-y divide-border text-sm">
            {roles.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2.5">
                <span className="font-medium">{r.name}</span>
                <span className="font-mono text-xs text-muted-foreground">{r.code}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default function FactoryRolesPage() {
  return (
    <FactoryShell
      pageTitle="Roles & Permissions"
      requiredPermission={PERMISSION_CODES.FACTORY_ROLES_READ}
    >
      {() => <FactoryRolesContent />}
    </FactoryShell>
  );
}
