"use client";

import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  MoreVertical,
  Pencil,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { cn } from "@/lib/utils";
import type { PlatformUserStats } from "@/modules/platform/admin-service";

export interface PlatformUserRow {
  id: string;
  email: string;
  displayName: string | null;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  status: string;
  createdAt: string;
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
    className: "border-violet-200 bg-violet-50 text-violet-800",
  },
  factory_manager: {
    label: "Factory Manager",
    className: "border-indigo-200 bg-indigo-50 text-indigo-800",
  },
  factory_employee: {
    label: "Factory Staff",
    className: "border-sky-200 bg-sky-50 text-sky-800",
  },
  customer_retail: {
    label: "Retail Customer",
    className: "border-blue-200 bg-blue-50 text-blue-700",
  },
  customer_business: {
    label: "Wholesale Buyer",
    className: "border-teal-200 bg-teal-50 text-teal-800",
  },
  customer_distributor: {
    label: "Distributor",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
};

function getInitials(name: string | null, email: string): string {
  const source = (name?.trim() || email.split("@")[0] || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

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

export function UsersManagementClient({
  users,
  totalCount,
  page,
  pageSize,
  hasNextPage,
  stats,
  search = "",
  status = "",
  role = "",
  sort = "newest",
}: {
  users: PlatformUserRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
  stats: PlatformUserStats;
  search?: string;
  status?: string;
  role?: string;
  sort?: string;
}) {
  const router = useRouter();
  const [searchDraft, setSearchDraft] = useState(search);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Edit user modal state
  const [editingUser, setEditingUser] = useState<PlatformUserRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editStatus, setEditStatus] = useState<"active" | "suspended" | "pending" | "deactivated">(
    "active"
  );
  const [editVerified, setEditVerified] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function buildUrl(overrides: {
    search?: string | null;
    status?: string | null;
    role?: string | null;
    sort?: string | null;
    page?: number;
    pageSize?: number;
  }): string {
    const params = new URLSearchParams();
    const s = overrides.search === undefined ? search : overrides.search;
    const st = overrides.status === undefined ? status : overrides.status;
    const r = overrides.role === undefined ? role : overrides.role;
    const so = overrides.sort === undefined ? sort : overrides.sort;
    const p = overrides.page ?? 1;
    const ps = overrides.pageSize ?? pageSize;

    if (s) params.set("search", s);
    if (st) params.set("status", st);
    if (r) params.set("role", r);
    if (so && so !== "newest") params.set("sort", so);
    if (p > 1) params.set("page", String(p));
    if (ps !== 10) params.set("pageSize", String(ps));

    const qs = params.toString();
    return qs ? `/su/users?${qs}` : "/su/users";
  }

  function handleSearchChange(val: string) {
    setSearchDraft(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      router.push(buildUrl({ search: val.trim() || null, page: 1 }));
    }, 350);
  }

  function openEditModal(u: PlatformUserRow) {
    setOpenMenuId(null);
    setEditingUser(u);
    setEditName(u.displayName ?? "");
    setEditEmail(u.email);
    setEditStatus(
      (["active", "suspended", "pending", "deactivated"].includes(u.status)
        ? u.status
        : "active") as "active" | "suspended" | "pending" | "deactivated"
    );
    setEditVerified(u.emailVerified);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/su/users/edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: editingUser.id,
          displayName: editName.trim(),
          email: editEmail.trim(),
          status: editStatus,
          emailVerified: editVerified,
          reason: "Updated from Super Admin Users Management",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(extractApiError(data, res.status));
      setMessage("User profile updated successfully.");
      setEditingUser(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update user.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleApprove(
    userId: string,
    roleType: "factory_owner" | "customer_retail" | "customer_business"
  ) {
    setOpenMenuId(null);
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
      if (!res.ok) throw new Error(extractApiError(data, res.status));
      setMessage(
        roleType === "factory_owner"
          ? "User approved as Factory Owner."
          : "User approved as Customer."
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleStatusToggle(userId: string, nextStatus: "active" | "suspended") {
    setOpenMenuId(null);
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
      if (!res.ok) throw new Error(extractApiError(data, res.status));
      setMessage(`User status updated to ${nextStatus}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRevokeSessions(userId: string) {
    setOpenMenuId(null);
    setBusyId(userId);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/su/users/revoke-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, reason: "Revoked from Users Management" }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        revokedCount?: number;
        data?: { revokedCount?: number };
      };
      if (!res.ok) throw new Error(extractApiError(data, res.status));
      const count = data.data?.revokedCount ?? data.revokedCount ?? 0;
      setMessage(`Revoked ${count} active session(s).`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke sessions.");
    } finally {
      setBusyId(null);
    }
  }

  function handleExportCsv() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (role) params.set("role", role);
    if (sort) params.set("sort", sort);
    const link = document.createElement("a");
    link.href = `/api/su/users/export?${params.toString()}`;
    link.setAttribute("download", "");
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function toggleSelectAll() {
    if (selectedIds.size === users.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(users.map((u) => u.id)));
    }
  }

  function toggleRow(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const startIdx = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIdx = Math.min(page * pageSize, totalCount);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="space-y-5">
      {/* Main Content Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#075532]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Users Management
            </h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Manage platform users, roles, approvals, and access permissions
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-white px-3.5 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted-surface sm:text-sm"
        >
          <Download className="h-4 w-4 text-[#075532]" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* 4 Summary KPI Cards (100% Real Database Counts) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => router.push(buildUrl({ status: null, role: null, page: 1 }))}
          className={cn(
            "flex items-center gap-3.5 rounded-xl border bg-white p-4 text-left shadow-xs transition-colors hover:border-[#075532]",
            !status && !role ? "border-[#075532]/50 ring-1 ring-[#075532]/15" : "border-border"
          )}
        >
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Users</p>
            <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-foreground">
              {stats.totalUsers}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => router.push(buildUrl({ status: "active", page: 1 }))}
          className={cn(
            "flex items-center gap-3.5 rounded-xl border bg-white p-4 text-left shadow-xs transition-colors hover:border-blue-400",
            status === "active" ? "border-blue-500 ring-1 ring-blue-500/20" : "border-border"
          )}
        >
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <UserCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Active Users</p>
            <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-foreground">
              {stats.activeUsers}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => router.push(buildUrl({ status: "pending", page: 1 }))}
          className={cn(
            "flex items-center gap-3.5 rounded-xl border bg-white p-4 text-left shadow-xs transition-colors hover:border-amber-400",
            status === "pending" ? "border-amber-500 ring-1 ring-amber-500/20" : "border-border"
          )}
        >
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Pending Approval</p>
            <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-foreground">
              {stats.pendingApproval}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => router.push(buildUrl({ sort: "newest", status: null, page: 1 }))}
          className="flex items-center gap-3.5 rounded-xl border border-border bg-white p-4 text-left shadow-xs transition-colors hover:border-purple-400"
        >
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-purple-50 text-purple-600">
            <UserPlus className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">New This Month</p>
            <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-foreground">
              {stats.newThisMonth}
            </p>
          </div>
        </button>
      </div>

      {/* Feedback Alerts */}
      {message && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage(null)} aria-label="Dismiss message">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-white p-3 shadow-xs lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchDraft}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by name, email or user ID..."
            aria-label="Search users"
            className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground focus:border-[#075532] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by role"
            value={role}
            onChange={(e) => router.push(buildUrl({ role: e.target.value || null, page: 1 }))}
            className="h-9 rounded-lg border border-border bg-white px-2.5 text-xs font-medium text-foreground focus:border-[#075532] focus:outline-none"
          >
            <option value="">All Roles</option>
            {Object.entries(ROLE_LABELS).map(([code, meta]) => (
              <option key={code} value={code}>
                {meta.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => router.push(buildUrl({ status: e.target.value || null, page: 1 }))}
            className="h-9 rounded-lg border border-border bg-white px-2.5 text-xs font-medium text-foreground focus:border-[#075532] focus:outline-none"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
            <option value="deactivated">Deactivated</option>
          </select>

          <select
            aria-label="Sort users"
            value={sort}
            onChange={(e) => router.push(buildUrl({ sort: e.target.value, page: 1 }))}
            className="h-9 rounded-lg border border-border bg-white px-2.5 text-xs font-medium text-foreground focus:border-[#075532] focus:outline-none"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name_asc">Name: A–Z</option>
            <option value="name_desc">Name: Z–A</option>
          </select>

          {(search || status || role) && (
            <button
              type="button"
              onClick={() => {
                setSearchDraft("");
                router.push("/su/users");
              }}
              className="h-9 rounded-lg border border-border px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Contextual Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#075532]/25 bg-[#E8F5EC] px-4 py-2 text-xs text-[#075532]">
          <span className="font-semibold">{selectedIds.size} user(s) selected</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="rounded-md bg-white px-2.5 py-1 font-semibold text-[#075532] shadow-xs hover:bg-emerald-50"
            >
              Export Filtered CSV
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="font-medium hover:underline"
            >
              Clear selection
            </button>
          </div>
        </div>
      )}

      {/* Main Users Table Card */}
      <div className="overflow-hidden rounded-xl border border-border bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 text-xs text-muted-foreground">
          <span>
            Showing{" "}
            <strong className="font-semibold text-foreground">
              {startIdx}–{endIdx}
            </strong>{" "}
            of <strong className="font-semibold text-foreground">{totalCount}</strong> users
          </span>

          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => router.push(buildUrl({ pageSize: Number(e.target.value), page: 1 }))}
              className="h-7 rounded-md border border-border bg-white px-2 text-xs font-medium text-foreground"
            >
              {[10, 25, 50, 100].map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead className="border-b border-border bg-[#F8FAF8] text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all users on page"
                    checked={users.length > 0 && selectedIds.size === users.length}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded accent-[#075532]"
                  />
                </th>
                <th className="w-10 px-2 py-3">#</th>
                <th className="px-3 py-3">User</th>
                <th className="px-3 py-3">Email</th>
                <th className="px-3 py-3">Current Role</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Verified</th>
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-sm text-muted-foreground">
                    No users match the selected filters.
                  </td>
                </tr>
              ) : (
                users.map((u, idx) => {
                  const busy = busyId === u.id;
                  const isSuperAdmin =
                    u.roles.includes("super_admin") || u.roles.includes("platform_admin");
                  const isFactoryOwner = u.roles.includes("factory_owner");
                  const isCustomer =
                    u.roles.includes("customer_retail") ||
                    u.roles.includes("customer_business") ||
                    u.roles.includes("customer_distributor");
                  const rowNum = (page - 1) * pageSize + idx + 1;

                  return (
                    <tr key={u.id} className="transition-colors hover:bg-[#F8FAF8]">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${u.displayName || u.email}`}
                          checked={selectedIds.has(u.id)}
                          onChange={() => toggleRow(u.id)}
                          className="h-4 w-4 rounded accent-[#075532]"
                        />
                      </td>
                      <td className="px-2 py-3 text-xs tabular-nums text-muted-foreground">
                        {rowNum}
                      </td>
                      <td className="px-3 py-3">
                        <Link
                          href={`/su/users/${encodeURIComponent(u.id)}`}
                          className="flex items-center gap-2.5 group"
                        >
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F5EC] text-xs font-bold text-[#075532]">
                            {getInitials(u.displayName, u.email)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground group-hover:text-[#075532]">
                              {u.displayName || "Unnamed User"}
                            </p>
                            <p className="truncate font-mono text-[11px] text-muted-foreground">
                              ID: {u.id.slice(0, 8)}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-xs text-muted-foreground">{u.email}</td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {u.roles.length === 0 ? (
                            <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                              Pending Role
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
                                  className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.className}`}
                                >
                                  {meta.label}
                                </span>
                              );
                            })
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
                            u.status === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : u.status === "pending"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-rose-50 text-rose-700"
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              u.status === "active"
                                ? "bg-emerald-600"
                                : u.status === "pending"
                                  ? "bg-amber-500"
                                  : "bg-rose-600"
                            )}
                          />
                          {u.status}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        {u.emailVerified ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                            Unverified
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="relative inline-flex items-center justify-end gap-1">
                          <Link
                            href={`/su/users/${encodeURIComponent(u.id)}`}
                            aria-label={`View profile for ${u.displayName || u.email}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white text-muted-foreground hover:border-[#075532] hover:text-[#075532]"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            aria-label={`Edit ${u.displayName || u.email}`}
                            disabled={busy}
                            onClick={() => openEditModal(u)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white text-muted-foreground hover:border-[#075532] hover:text-[#075532]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`More actions for ${u.displayName || u.email}`}
                            disabled={busy}
                            onClick={() => setOpenMenuId((curr) => (curr === u.id ? null : u.id))}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white text-muted-foreground hover:border-[#075532] hover:text-[#075532]"
                          >
                            <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>

                          {openMenuId === u.id && (
                            <div
                              role="menu"
                              className="absolute right-0 top-full z-30 mt-1 w-52 rounded-xl border border-border bg-white p-1.5 text-left shadow-xl"
                            >
                              <Link
                                href={`/su/users/${encodeURIComponent(u.id)}`}
                                onClick={() => setOpenMenuId(null)}
                                className="block rounded-lg px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted-surface"
                              >
                                View Full Profile
                              </Link>
                              <button
                                type="button"
                                onClick={() => openEditModal(u)}
                                className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-foreground hover:bg-muted-surface"
                              >
                                Edit Account
                              </button>
                              {!isSuperAdmin && !isFactoryOwner && (
                                <button
                                  type="button"
                                  onClick={() => handleApprove(u.id, "factory_owner")}
                                  className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-[#075532] hover:bg-[#E8F5EC]"
                                >
                                  Approve Factory Owner
                                </button>
                              )}
                              {!isSuperAdmin && !isCustomer && (
                                <button
                                  type="button"
                                  onClick={() => handleApprove(u.id, "customer_retail")}
                                  className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-foreground hover:bg-muted-surface"
                                >
                                  Approve Customer
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRevokeSessions(u.id)}
                                className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-foreground hover:bg-muted-surface"
                              >
                                Revoke Active Sessions
                              </button>
                              {!isSuperAdmin && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleStatusToggle(
                                      u.id,
                                      u.status === "active" ? "suspended" : "active"
                                    )
                                  }
                                  className={cn(
                                    "mt-1 block w-full rounded-lg border-t border-border px-3 py-1.5 text-left text-xs font-semibold",
                                    u.status === "active"
                                      ? "text-rose-600 hover:bg-rose-50"
                                      : "text-emerald-700 hover:bg-emerald-50"
                                  )}
                                >
                                  {u.status === "active" ? "Suspend Account" : "Activate Account"}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs">
          <div className="flex items-center gap-2 rounded-lg bg-[#E8F5EC] px-3 py-1.5 text-[#075532]">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">All user data is securely managed and protected.</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => router.push(buildUrl({ page: page - 1 }))}
            >
              Prev
            </Button>
            <span className="font-semibold text-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasNextPage}
              onClick={() => router.push(buildUrl({ page: page + 1 }))}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Edit User Dialog */}
      <Dialog
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title="Edit User Account"
        description={editingUser ? `Updating ${editingUser.email}` : undefined}
        size="sm"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-foreground">Full Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              maxLength={120}
              className="mt-1 h-9 w-full rounded-lg border border-border px-3 text-sm focus:border-[#075532] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-foreground">Email Address</label>
            <input
              type="email"
              required
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              maxLength={255}
              className="mt-1 h-9 w-full rounded-lg border border-border px-3 text-sm focus:border-[#075532] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-foreground">Account Status</label>
            <select
              value={editStatus}
              onChange={(e) =>
                setEditStatus(e.target.value as "active" | "suspended" | "pending" | "deactivated")
              }
              className="mt-1 h-9 w-full rounded-lg border border-border bg-white px-3 text-sm focus:border-[#075532] focus:outline-none"
            >
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
              <option value="deactivated">Deactivated</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-foreground">
            <input
              type="checkbox"
              checked={editVerified}
              onChange={(e) => setEditVerified(e.target.checked)}
              className="h-4 w-4 accent-[#075532]"
            />
            <span>Mark email as verified</span>
          </label>
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" onClick={() => setEditingUser(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingEdit} className="bg-[#075532] hover:bg-[#043B25]">
              Save Changes
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
