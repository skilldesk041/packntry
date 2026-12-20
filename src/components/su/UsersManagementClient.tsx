"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface PlatformUserRow {
  id: string;
  email: string;
  displayName: string | null;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  status: string;
}

export function UsersManagementClient({ users }: { users: PlatformUserRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleApprove(
    userId: string,
    roleType: "factory_owner" | "customer_retail" | "customer_business"
  ) {
    setBusyId(userId);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/su/users/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, roleType }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? `Failed (${res.status})`);
      }
      setMessage(
        roleType === "factory_owner"
          ? "User approved as Factory Owner! They can now sign in at /factory/login."
          : "User approved as Customer! They can now sign in at /customer/login."
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleStatusToggle(userId: string, nextStatus: "active" | "suspended") {
    setBusyId(userId);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/su/users/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          status: nextStatus,
          reason: `Super Admin set status to ${nextStatus}`,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? `Status update failed (${res.status})`);
      }
      setMessage(`User status updated to ${nextStatus}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted-foreground">
            <tr>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Verified</th>
              <th className="py-2 pr-4">MFA</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2">Approve / Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((u) => {
              const busy = busyId === u.id;
              return (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4 font-medium text-foreground">{u.email}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">{u.displayName ?? "—"}</td>
                  <td className="py-2.5 pr-4">{u.emailVerified ? "Yes" : "No"}</td>
                  <td className="py-2.5 pr-4">{u.twoFactorEnabled ? "Enabled" : "Off"}</td>
                  <td className="py-2.5 pr-4">
                    <StatusBadge
                      status={
                        u.status === "active"
                          ? "active"
                          : u.status === "pending"
                            ? "pending"
                            : "inactive"
                      }
                      label={u.status}
                    />
                  </td>
                  <td className="py-2.5">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApprove(u.id, "factory_owner")}
                        className="rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-50"
                      >
                        Approve Factory Owner
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApprove(u.id, "customer_retail")}
                        className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted/40 disabled:opacity-50"
                      >
                        Approve Customer
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleStatusToggle(u.id, u.status === "active" ? "suspended" : "active")
                        }
                        className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"
                      >
                        {u.status === "active" ? "Suspend" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
