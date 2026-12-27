"use client";

import {
  Activity,
  Bell,
  Building2,
  CalendarDays,
  ChevronRight,
  Download,
  ExternalLink,
  Factory,
  FileText,
  History,
  IndianRupee,
  Package,
  Save,
  Settings,
  Shield,
  ShoppingCart,
  Sliders,
  Store,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { ProductImage } from "@/components/shared/ProductImage";
import { Button } from "@/components/ui/Button";
import { cn, formatINR } from "@/lib/utils";
import type { FactorySettingDomain } from "@/server/db/schema/manufacturing/factory-settings";

type SettingsTab =
  | "general"
  | "organization"
  | "hr"
  | "payroll"
  | "production"
  | "inventory"
  | "sales_purchase"
  | "marketplace"
  | "finance"
  | "notifications"
  | "security"
  | "audit"
  | "advanced";

export interface SettingsCenterSnapshot {
  profile: {
    id: string;
    factoryName: string;
    legalBusinessName: string;
    employeeCodePrefix: string;
    gstin: string;
    pan: string;
    currency: string;
    timezone: string;
    locale: string;
    contactEmail: string;
    contactPhone: string;
    address: string;
    status: string;
    createdAt: string;
    updatedAt: string;
  } | null;
  stats: {
    employees: number;
    products: number;
    activeMos: number;
    monthlyPayroll: number;
  };
  domains: Record<FactorySettingDomain, Record<string, unknown>>;
  versions: Record<string, number>;
  hrSettings: Record<string, unknown> | null;
  departments: Array<{ id: string; code: string; name: string; status: string }>;
  auditLogs: Array<{ id: string; eventType: string; outcome: string; createdAt: string }>;
  migrationPending: boolean;
}

const TABS: Array<{ id: SettingsTab; label: string; icon: typeof Settings }> = [
  { id: "general", label: "General", icon: Settings },
  { id: "organization", label: "Organization", icon: Building2 },
  { id: "hr", label: "HR & Attendance", icon: Users },
  { id: "payroll", label: "Payroll & Salary", icon: IndianRupee },
  { id: "production", label: "Production", icon: Factory },
  { id: "inventory", label: "Inventory", icon: Package },
  { id: "sales_purchase", label: "Sales & Purchase", icon: ShoppingCart },
  { id: "marketplace", label: "Marketplace", icon: Store },
  { id: "finance", label: "Finance & Tax", icon: Wallet },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Shield },
  { id: "audit", label: "Audit History", icon: History },
  { id: "advanced", label: "Advanced", icon: Sliders },
];

export function FactorySettingsCenterClient({
  initialData,
}: {
  initialData: SettingsCenterSnapshot;
}) {
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [general, setGeneral] = useState(() => ({
    factoryName: initialData.profile?.factoryName ?? "",
    legalBusinessName: initialData.profile?.legalBusinessName ?? "",
    employeeCodePrefix: initialData.profile?.employeeCodePrefix ?? "EMP",
    gstin: initialData.profile?.gstin ?? "",
    pan: initialData.profile?.pan ?? "",
    currency: initialData.profile?.currency ?? "INR",
    timezone: initialData.profile?.timezone ?? "Asia/Kolkata",
    locale: initialData.profile?.locale ?? "en-IN",
    contactEmail: initialData.profile?.contactEmail ?? "",
    contactPhone: initialData.profile?.contactPhone ?? "",
    address: initialData.profile?.address ?? "",
  }));

  const [domains, setDomains] = useState<Record<FactorySettingDomain, Record<string, unknown>>>(
    initialData.domains
  );
  const [dirtyGeneral, setDirtyGeneral] = useState(false);
  const [dirtyDomains, setDirtyDomains] = useState<Set<FactorySettingDomain>>(() => new Set());
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const hasUnsaved = dirtyGeneral || dirtyDomains.size > 0;
  const logoUrl = String(domains.branding?.logoUrl ?? "");
  const isPaused = Boolean(domains.advanced?.factoryPaused);

  function updateGeneral<K extends keyof typeof general>(key: K, value: (typeof general)[K]) {
    setGeneral((prev) => ({ ...prev, [key]: value }));
    setDirtyGeneral(true);
    setFeedback(null);
  }

  function updateDomain(domain: FactorySettingDomain, key: string, value: unknown) {
    setDomains((prev) => ({
      ...prev,
      [domain]: { ...(prev[domain] ?? {}), [key]: value },
    }));
    setDirtyDomains((prev) => {
      const next = new Set(prev);
      next.add(domain);
      return next;
    });
    setFeedback(null);
  }

  async function handleSaveAll() {
    if (!hasUnsaved) return;
    setSaving(true);
    setFeedback(null);
    try {
      if (dirtyGeneral) {
        const res = await fetch("/api/factory/settings/center", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "general", payload: general }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: { message?: string };
        };
        if (!res.ok || !json.ok) {
          throw new Error(json.error?.message || "Failed to save general factory settings.");
        }
        setDirtyGeneral(false);
      }

      for (const dom of dirtyDomains) {
        const res = await fetch("/api/factory/settings/center", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: "domain",
            payload: { domain: dom, config: domains[dom] ?? {} },
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: { message?: string };
        };
        if (!res.ok || !json.ok) {
          throw new Error(json.error?.message || `Failed to save ${dom} settings.`);
        }
      }

      setDirtyDomains(new Set());
      setFeedback({ type: "success", text: "Factory settings saved successfully." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Unable to save settings.",
      });
    } finally {
      setSaving(false);
    }
  }

  const sinceDate = initialData.profile?.createdAt
    ? new Date(initialData.profile.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

  return (
    <div className="space-y-4">
      {/* Header matching reference */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#075532]">
            <Settings className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-bold leading-tight text-foreground">
              Factory Settings
            </h1>
            <p className="text-xs text-muted-foreground">
              Configure your factory, operations, HR, payroll, inventory, and system preferences.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/products"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-foreground hover:bg-muted-surface"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>View Public Catalogue</span>
          </Link>
          <Button
            size="sm"
            loading={saving}
            disabled={!hasUnsaved}
            onClick={handleSaveAll}
            className="h-9 gap-1.5 bg-[#075532] text-white hover:bg-[#086B3E] disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{hasUnsaved ? "Save Changes" : "Saved"}</span>
          </Button>
        </div>
      </div>

      {/* Overview Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#CBE8D3] bg-[#EEF8F1] p-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#CBE8D3] bg-white">
            {logoUrl ? (
              <ProductImage src={logoUrl} alt={general.factoryName || "Factory"} sizes="56px" />
            ) : (
              <Factory className="h-7 w-7 text-[#075532]" aria-hidden="true" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-foreground">
                {general.factoryName || "Factory Profile Not Configured"}
              </h2>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                  isPaused
                    ? "bg-amber-100 text-amber-800"
                    : initialData.profile?.status === "suspended"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-emerald-100 text-emerald-800"
                )}
              >
                {isPaused ? "Paused" : initialData.profile?.status || "Active"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Factory ID:{" "}
              <span className="font-mono font-semibold text-foreground">
                {initialData.profile ? initialData.profile.id.slice(0, 8).toUpperCase() : "—"}
              </span>{" "}
              · Since: {sinceDate}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-[#CBE8D3] pt-3 sm:grid-cols-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          {[
            { label: "Employees", value: String(initialData.stats.employees), icon: Users },
            { label: "Products", value: String(initialData.stats.products), icon: Package },
            { label: "Active MOs", value: String(initialData.stats.activeMos), icon: FileText },
            {
              label: "Monthly Payroll",
              value: formatINR(initialData.stats.monthlyPayroll.toFixed(0)),
              icon: IndianRupee,
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-extrabold tabular-nums text-foreground">
                    {stat.value}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Horizontal Settings Tabs */}
      <div
        role="tablist"
        aria-label="Factory settings categories"
        className="flex gap-1.5 overflow-x-auto rounded-xl border border-border bg-white p-1.5 shadow-sm [scrollbar-width:none]"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "bg-[#075532] text-white"
                  : "text-[#475467] hover:bg-[#F6F8F7] hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {initialData.migrationPending && (
        <InlineAlert variant="warning">
          Extended settings store table is awaiting migration (
          <code>drizzle/0018_factory_settings_center.sql</code>). Run{" "}
          <code>npm run db:migrate</code> to persist domain tabs. Core Factory Information saves
          directly to <code>factory_profiles</code>.
        </InlineAlert>
      )}

      {feedback && (
        <InlineAlert variant={feedback.type === "success" ? "success" : "error"}>
          {feedback.text}
        </InlineAlert>
      )}

      {/* GENERAL TAB */}
      {activeTab === "general" && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="space-y-4 xl:col-span-8">
            <div className="rounded-xl border border-border bg-white p-5">
              <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
                <Building2 className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                <span>Factory Information</span>
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Field
                  label="Factory Name *"
                  value={general.factoryName}
                  onChange={(v) => updateGeneral("factoryName", v)}
                />
                <Field
                  label="Legal Business Name"
                  value={general.legalBusinessName}
                  onChange={(v) => updateGeneral("legalBusinessName", v)}
                />
                <Field
                  label="Employee Code Prefix *"
                  value={general.employeeCodePrefix}
                  onChange={(v) => updateGeneral("employeeCodePrefix", v.toUpperCase())}
                />
                <Field
                  label="GSTIN (Format validated)"
                  value={general.gstin}
                  placeholder="e.g. 09ABCDE1234F1Z5"
                  onChange={(v) => updateGeneral("gstin", v.toUpperCase())}
                />
                <Field
                  label="PAN"
                  value={general.pan}
                  placeholder="e.g. ABCDE1234F"
                  onChange={(v) => updateGeneral("pan", v.toUpperCase())}
                />
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">Currency</label>
                  <select
                    value={general.currency}
                    onChange={(e) => updateGeneral("currency", e.target.value)}
                    className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:border-[#075532] focus:outline-none"
                  >
                    <option value="INR">Indian Rupee (INR)</option>
                    <option value="USD">US Dollar (USD)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">Timezone</label>
                  <select
                    value={general.timezone}
                    onChange={(e) => updateGeneral("timezone", e.target.value)}
                    className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:border-[#075532] focus:outline-none"
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (GMT+05:30)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Locale / Language
                  </label>
                  <select
                    value={general.locale}
                    onChange={(e) => updateGeneral("locale", e.target.value)}
                    className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:border-[#075532] focus:outline-none"
                  >
                    <option value="en-IN">English (India) — en-IN</option>
                    <option value="en-US">English (US) — en-US</option>
                  </select>
                </div>
                <Field
                  label="Contact Email"
                  type="email"
                  value={general.contactEmail}
                  onChange={(v) => updateGeneral("contactEmail", v)}
                />
                <Field
                  label="Contact Phone"
                  value={general.contactPhone}
                  onChange={(v) => updateGeneral("contactPhone", v)}
                />
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Factory Address
                  </label>
                  <textarea
                    rows={2}
                    value={general.address}
                    onChange={(e) => updateGeneral("address", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs focus:border-[#075532] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-white p-5">
              <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
                <Sliders className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                <span>System Preferences</span>
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <SelectField
                  label="Date Format"
                  value={String(domains.system?.dateFormat ?? "DD MMM YYYY")}
                  options={[
                    ["DD MMM YYYY", "DD MMM YYYY (26 Dec 2026)"],
                    ["DD/MM/YYYY", "DD/MM/YYYY"],
                    ["YYYY-MM-DD", "YYYY-MM-DD"],
                  ]}
                  onChange={(v) => updateDomain("system", "dateFormat", v)}
                />
                <SelectField
                  label="Time Format"
                  value={String(domains.system?.timeFormat ?? "12h")}
                  options={[
                    ["12h", "12 Hour (02:30 PM)"],
                    ["24h", "24 Hour (14:30)"],
                  ]}
                  onChange={(v) => updateDomain("system", "timeFormat", v)}
                />
                <SelectField
                  label="Number Format"
                  value={String(domains.system?.numberFormat ?? "en-IN")}
                  options={[
                    ["en-IN", "Indian (1,23,456.78)"],
                    ["en-US", "International (123,456.78)"],
                  ]}
                  onChange={(v) => updateDomain("system", "numberFormat", v)}
                />
              </div>
            </div>
          </div>

          {/* Right Rail */}
          <div className="space-y-4 xl:col-span-4">
            <div className="rounded-xl border border-border bg-white p-4 space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Factory className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                <span>Factory Logo &amp; Branding</span>
              </h2>
              <div className="flex items-center gap-3">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border bg-[#F6F8F7]">
                  {logoUrl ? (
                    <ProductImage src={logoUrl} alt="Factory Logo" sizes="64px" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#075532]">
                      <Factory className="h-7 w-7" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <input
                    type="url"
                    value={logoUrl}
                    onChange={(e) => updateDomain("branding", "logoUrl", e.target.value)}
                    placeholder="Logo URL (https://...)"
                    className="h-8 w-full rounded-lg border border-border bg-background px-2.5 text-xs focus:border-[#075532] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={String(domains.branding?.tagline ?? "")}
                    onChange={(e) => updateDomain("branding", "tagline", e.target.value)}
                    placeholder="Factory tagline"
                    className="h-8 w-full rounded-lg border border-border bg-background px-2.5 text-xs focus:border-[#075532] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-white p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Activity className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                <span>Operational Status</span>
              </h2>
              <label className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-border bg-[#F8FAF9] p-3">
                <div>
                  <p className="text-xs font-semibold text-foreground">Factory Active</p>
                  <p className="text-[11px] text-muted-foreground">
                    Pause or enable new factory operations.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={!isPaused}
                  onChange={(e) => updateDomain("advanced", "factoryPaused", !e.target.checked)}
                  className="h-4 w-4 accent-[#075532]"
                />
              </label>
            </div>

            <div className="rounded-xl border border-border bg-white p-4">
              <h2 className="text-sm font-bold text-foreground">Quick Configuration</h2>
              <div className="mt-2.5 divide-y divide-border text-xs">
                <Link
                  href="/factory/employees"
                  className="flex items-center justify-between py-2.5 hover:text-[#075532]"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <CalendarDays className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                    HR Hub &amp; Attendance
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </Link>
                <a
                  href="/api/factory/settings/export"
                  className="flex items-center justify-between py-2.5 hover:text-[#075532]"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <Download className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                    Export Settings Backup (JSON)
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "organization" && (
        <div className="rounded-xl border border-border bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Departments ({initialData.departments.length})
            </h2>
            <Link
              href="/factory/employees"
              className="text-xs font-semibold text-[#075532] hover:underline"
            >
              Manage in HR Hub →
            </Link>
          </div>
          {initialData.departments.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No departments configured yet. Create departments inside HR Hub → Settings.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {initialData.departments.map((d) => (
                <div key={d.id} className="rounded-lg border border-border bg-[#F8FAF9] p-3">
                  <p className="text-sm font-semibold text-foreground">{d.name}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {d.code} · {d.status}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "hr" && (
        <div className="rounded-xl border border-border bg-white p-5 space-y-3">
          <h2 className="text-base font-bold text-foreground">HR &amp; Attendance Policies</h2>
          <p className="text-xs text-muted-foreground">
            Managed directly inside the centralized HR Hub Settings tab so policies stay in one
            source of truth.
          </p>
          <Link href="/factory/employees">
            <Button size="sm">Open HR Hub Settings →</Button>
          </Link>
        </div>
      )}

      {activeTab === "payroll" && (
        <div className="rounded-xl border border-border bg-white p-5 space-y-3">
          <h2 className="text-base font-bold text-foreground">
            Payroll &amp; Salary Configuration
          </h2>
          <p className="text-xs text-muted-foreground">
            Active proration divisor:{" "}
            <strong>{String(initialData.hrSettings?.prorationDivisorDays ?? 26)} days</strong> · OT
            multiplier:{" "}
            <strong>{String(initialData.hrSettings?.overtimeMultiplier ?? "1.00")}x</strong>
          </p>
          <Link href="/factory/employees">
            <Button size="sm">Manage Payroll Policies →</Button>
          </Link>
        </div>
      )}

      {activeTab === "production" && (
        <DomainFormCard
          title="Production & Manufacturing Settings"
          domain="production"
          config={domains.production}
          fields={[
            { key: "moPrefix", label: "MO Prefix", type: "text" },
            { key: "batchPrefix", label: "Batch Prefix", type: "text" },
            { key: "allowMaterialVariancePct", label: "Allowed Variance (%)", type: "number" },
            { key: "requireQualityCheck", label: "Require Quality Inspection", type: "boolean" },
            {
              key: "requireCompletionApproval",
              label: "Require Completion Approval",
              type: "boolean",
            },
            { key: "trackWastage", label: "Track Wastage & Scrap", type: "boolean" },
          ]}
          onChange={updateDomain}
        />
      )}

      {activeTab === "inventory" && (
        <DomainFormCard
          title="Inventory & Warehouse Settings"
          domain="inventory"
          config={domains.inventory}
          fields={[
            { key: "skuPrefix", label: "SKU Prefix", type: "text" },
            { key: "lowStockThreshold", label: "Low Stock Threshold", type: "number" },
            { key: "allowNegativeStock", label: "Allow Negative Stock", type: "boolean" },
            { key: "enableStockReservation", label: "Enable Stock Reservation", type: "boolean" },
            { key: "enableBatchTracking", label: "Enable Batch Tracking", type: "boolean" },
            {
              key: "requireAdjustmentApproval",
              label: "Require Adjustment Approval",
              type: "boolean",
            },
          ]}
          onChange={updateDomain}
        />
      )}

      {activeTab === "sales_purchase" && (
        <DomainFormCard
          title="Sales & Purchase Numbering & Policies"
          domain="sales_purchase"
          config={domains.sales_purchase}
          fields={[
            { key: "salesOrderPrefix", label: "Sales Order Prefix", type: "text" },
            { key: "invoicePrefix", label: "Invoice Prefix", type: "text" },
            { key: "quotationPrefix", label: "Quotation Prefix", type: "text" },
            { key: "poPrefix", label: "Purchase Order Prefix", type: "text" },
            { key: "grnPrefix", label: "GRN Prefix", type: "text" },
            {
              key: "defaultPaymentTermsDays",
              label: "Default Payment Terms (Days)",
              type: "number",
            },
            { key: "requirePoApproval", label: "Require PO Approval", type: "boolean" },
          ]}
          onChange={updateDomain}
        />
      )}

      {activeTab === "marketplace" && (
        <DomainFormCard
          title="Marketplace & Public Factory Profile"
          domain="marketplace"
          config={domains.marketplace}
          fields={[
            { key: "publicVisible", label: "Public Profile Visible", type: "boolean" },
            { key: "acceptRetailOrders", label: "Accept Retail Orders", type: "boolean" },
            { key: "acceptWholesaleOrders", label: "Accept Wholesale Orders", type: "boolean" },
            { key: "acceptQuoteRequests", label: "Accept Quotation Requests", type: "boolean" },
            {
              key: "acceptCustomManufacturing",
              label: "Accept Custom Manufacturing",
              type: "boolean",
            },
            { key: "dispatchLeadTimeDays", label: "Dispatch Lead Time (Days)", type: "number" },
            { key: "minOrderValueInr", label: "Min Order Value (INR)", type: "number" },
          ]}
          onChange={updateDomain}
        />
      )}

      {activeTab === "finance" && (
        <DomainFormCard
          title="Finance & Tax Configuration"
          domain="finance"
          config={domains.finance}
          fields={[
            { key: "defaultGstRatePct", label: "Default GST Rate (%)", type: "number" },
            { key: "requireExpenseApproval", label: "Require Expense Approval", type: "boolean" },
            { key: "lockClosedPeriods", label: "Lock Closed Financial Periods", type: "boolean" },
          ]}
          onChange={updateDomain}
        />
      )}

      {activeTab === "notifications" && (
        <DomainFormCard
          title="Notification Preferences"
          domain="notifications"
          config={domains.notifications}
          fields={[
            { key: "inAppEnabled", label: "In-App Notifications", type: "boolean" },
            { key: "emailEnabled", label: "Email Notifications", type: "boolean" },
            { key: "lowStockAlerts", label: "Low Stock Alerts", type: "boolean" },
            { key: "newOrderAlerts", label: "New Order Alerts", type: "boolean" },
            { key: "payrollAlerts", label: "Payroll Alerts", type: "boolean" },
            { key: "attendanceAlerts", label: "Attendance Alerts", type: "boolean" },
            { key: "securityAlerts", label: "Security Alerts", type: "boolean" },
          ]}
          onChange={updateDomain}
        />
      )}

      {activeTab === "security" && (
        <DomainFormCard
          title="Security & Access Controls"
          domain="security"
          config={domains.security}
          fields={[
            { key: "invitationExpiryHours", label: "Invitation Expiry (Hours)", type: "number" },
            { key: "sessionTimeoutHours", label: "Session Timeout (Hours)", type: "number" },
            { key: "requireMfaForAdmins", label: "Require MFA for Admins", type: "boolean" },
          ]}
          onChange={updateDomain}
        />
      )}

      {activeTab === "audit" && (
        <div className="rounded-xl border border-border bg-white p-5">
          <h2 className="text-base font-bold text-foreground">Recent Configuration Audit Logs</h2>
          {initialData.auditLogs.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              No configuration audit events recorded yet.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-border text-xs">
              {initialData.auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <span className="font-mono font-semibold text-foreground">{log.eventType}</span>
                  <span className="text-muted-foreground">
                    {log.outcome} · {new Date(log.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "advanced" && (
        <DomainFormCard
          title="Advanced Operational Controls"
          domain="advanced"
          config={domains.advanced}
          fields={[
            { key: "factoryPaused", label: "Temporarily Pause Factory", type: "boolean" },
            {
              key: "pauseNewMarketplaceOrders",
              label: "Pause New Marketplace Orders",
              type: "boolean",
            },
            {
              key: "pauseNewManufacturingOrders",
              label: "Pause New Manufacturing Orders",
              type: "boolean",
            },
          ]}
          onChange={updateDomain}
        />
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-foreground">{label}</label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:border-[#075532] focus:outline-none"
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<[string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-foreground">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:border-[#075532] focus:outline-none"
      >
        {options.map(([val, lbl]) => (
          <option key={val} value={val}>
            {lbl}
          </option>
        ))}
      </select>
    </div>
  );
}

function DomainFormCard({
  title,
  domain,
  config,
  fields,
  onChange,
}: {
  title: string;
  domain: FactorySettingDomain;
  config: Record<string, unknown>;
  fields: Array<{ key: string; label: string; type: "text" | "number" | "boolean" }>;
  onChange: (domain: FactorySettingDomain, key: string, value: unknown) => void;
}) {
  return (
    <div className="rounded-xl border border-border bg-white p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-foreground">{title}</h2>
        <span className="text-[11px] text-muted-foreground">Click Save Changes above to apply</span>
      </div>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((f) => {
          if (f.type === "boolean") {
            return (
              <label
                key={f.key}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-[#F8FAF9] px-3 py-2.5 text-xs font-medium text-foreground"
              >
                <span>{f.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(config?.[f.key])}
                  onChange={(e) => onChange(domain, f.key, e.target.checked)}
                  className="h-4 w-4 accent-[#075532]"
                />
              </label>
            );
          }
          return (
            <Field
              key={f.key}
              label={f.label}
              type={f.type}
              value={String(config?.[f.key] ?? "")}
              onChange={(v) => onChange(domain, f.key, f.type === "number" ? Number(v || 0) : v)}
            />
          );
        })}
      </div>
    </div>
  );
}
