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
  roles: string[];
}

const ROLE_LABELS: Record<string, { label: string; className: string }> = {
  super_admin: {
    label: "Super Admin",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  platform_admin: {
    label: "Platform Admin",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  factory_owner: {
    label: "Factory Owner",
    className: "border-indigo-200 bg-indigo-50 text-indigo-800",
  },
  factory_manager: {
    label: "Factory Manager",
    className: "border-indigo-200 bg-indigo-50 text-indigo-800",
  },
  factory_employee: {
    label: "Factory Employee",
    className: "border-sky-200 bg-sky-50 text-sky-800",
  },
  customer_retail: {
    label: "Retail Customer",
    className: "border-slate-200 bg-slate-50 text-slate-700",
  },
  customer_business: {
    label: "Business Customer",
    className: "border-slate-200 bg-slate-50 text-slate-700",
  },
  customer_distributor: {
    label: "Distributor",
    className: "border-purple-200 bg-purple-50 text-purple-800",
  },
};

function extractApiError(data: unknown, status: number): string {
  if (data && typeof data === "object" && "error" in data) {
    const err = (data as { error?: unknown }).error;
    if (typeof err === "string") return err;
    if (err && typeof err === "object" && "message" in err) {
      const msg = (err as { message?: unknown }).message;
      if (typeof msg === "string") return msg;
    }
  }
  return `Request failed (${status})`;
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
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(extractApiError(data, res.status));
      }
      setMessage(
        roleType === "factory_owner"
          ? "User approved as Factory Owner! They can now access all Factory Portal modules."
          : "User approved as Customer! They can now access the Customer Portal."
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
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(extractApiError(data, res.status));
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
              <th className="py-2 pr-4">Current Role</th>
              <th className="py-2 pr-4">Verified</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2">Approve / Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((u) => {
              const busy = busyId === u.id;
              const isSuperAdmin =
                u.roles.includes("super_admin") || u.roles.includes("platform_admin");
              const isFactoryOwner = u.roles.includes("factory_owner");
              const isCustomer =
                u.roles.includes("customer_retail") ||
                u.roles.includes("customer_business") ||
                u.roles.includes("customer_distributor");

              return (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4 font-medium text-foreground">{u.email}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">{u.displayName ?? "—"}</td>
                  <td className="py-2.5 pr-4">
                    <div className="flex flex-wrap gap-1.5">
                      {u.roles.length === 0 ? (
                        <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                          Pending Approval
                        </span>
                      ) : (
                        u.roles.map((code) => {
                          const meta = ROLE_LABELS[code] ?? {
                            label: code,
                            className: "border-border bg-muted-surface text-foreground",
                          };
                          return (
                            <span
                              key={code}
                              className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${meta.className}`}
                            >
                              {meta.label}
                            </span>
                          );
                        })
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 pr-4">{u.emailVerified ? "Yes" : "No"}</td>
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
                      {!isSuperAdmin && !isFactoryOwner && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleApprove(u.id, "factory_owner")}
                          className="rounded-md bg-brand-primary px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-primary-hover disabled:opacity-50"
                        >
                          Approve Factory Owner
                        </button>
                      )}
                      {!isSuperAdmin && !isCustomer && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleApprove(u.id, "customer_retail")}
                          className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted-surface disabled:opacity-50"
                        >
                          Approve Customer
                        </button>
                      )}
                      {!isSuperAdmin && (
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
                      )}
                      {isSuperAdmin && (
                        <span className="text-xs text-muted-foreground">Protected admin</span>
                      )}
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
