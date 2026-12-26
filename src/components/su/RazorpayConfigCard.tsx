"use client";

import { CreditCard, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input, PasswordInput } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface RazorpayPublicSummary {
  configured: boolean;
  enabled: boolean;
  mode: "test" | "live";
  keyId: string;
  hasKeySecret: boolean;
  keySecretHint: string | null;
  hasWebhookSecret: boolean;
  source: "database" | "environment" | "none";
}

export function RazorpayConfigCard({ initial }: { initial: RazorpayPublicSummary }) {
  const router = useRouter();
  const [summary, setSummary] = useState<RazorpayPublicSummary>(initial);
  const [enabled, setEnabled] = useState(initial.enabled);
  const [mode, setMode] = useState<"test" | "live">(initial.mode);
  const [keyId, setKeyId] = useState(initial.keyId);
  const [keySecret, setKeySecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/su/integrations/razorpay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled,
          mode,
          keyId: keyId.trim(),
          keySecret: keySecret.trim() || undefined,
          webhookSecret: webhookSecret.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as RazorpayPublicSummary & {
        error?: { message?: string } | string;
      };
      if (!res.ok) {
        const msg =
          typeof data.error === "string"
            ? data.error
            : data.error?.message || `Save failed (${res.status})`;
        throw new Error(msg);
      }
      setSummary(data);
      setKeySecret("");
      setWebhookSecret("");
      setMessage(
        "Razorpay credentials saved securely (encrypted in DB). Customer Portal checkout will use these credentials immediately."
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save Razorpay config.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-brand-primary" aria-hidden="true" />
          <CardTitle>Razorpay Payment Gateway</CardTitle>
        </div>
        <StatusBadge
          status={summary.enabled && summary.configured ? "active" : "pending"}
          label={
            summary.enabled && summary.configured
              ? `Live (${summary.mode.toUpperCase()})`
              : "Not Configured"
          }
        />
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Configure your Razorpay Key ID, Key Secret, and optional Webhook Secret here. Customer
          Portal checkout (<span className="font-mono">/customer/checkout</span>) reads these
          credentials automatically on the server. Secrets are encrypted with AES-256-GCM and never
          exposed to the browser.
        </p>

        {message && (
          <InlineAlert variant="success" title="Saved">
            {message}
          </InlineAlert>
        )}
        {error && (
          <InlineAlert variant="error" title="Save Failed">
            {error}
          </InlineAlert>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Mode">
              {(props) => (
                <select
                  {...props}
                  value={mode}
                  onChange={(e) => setMode(e.target.value as "test" | "live")}
                  className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="test">Test Mode (Sandbox)</option>
                  <option value="live">Live Mode (Production)</option>
                </select>
              )}
            </FormField>

            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                />
                <span>Enable Razorpay Checkout</span>
              </label>
            </div>

            <FormField label="Razorpay Key ID" required>
              {(props) => (
                <Input
                  {...props}
                  placeholder="rzp_test_xxxxxxxxxxxxxx"
                  value={keyId}
                  onChange={(e) => setKeyId(e.target.value)}
                  required
                />
              )}
            </FormField>

            <FormField
              label={
                summary.hasKeySecret
                  ? `Razorpay Key Secret (saved: ${summary.keySecretHint ?? "configured"})`
                  : "Razorpay Key Secret"
              }
            >
              {(props) => (
                <PasswordInput
                  {...props}
                  placeholder={
                    summary.hasKeySecret
                      ? "Leave blank to keep existing secret"
                      : "Enter Key Secret"
                  }
                  value={keySecret}
                  onChange={(e) => setKeySecret(e.target.value)}
                />
              )}
            </FormField>

            <div className="sm:col-span-2">
              <FormField
                label={
                  summary.hasWebhookSecret
                    ? "Webhook Secret (saved — leave blank to keep)"
                    : "Webhook Secret (optional)"
                }
              >
                {(props) => (
                  <PasswordInput
                    {...props}
                    placeholder="Enter Razorpay webhook secret for /api/public/webhooks/razorpay"
                    value={webhookSecret}
                    onChange={(e) => setWebhookSecret(e.target.value)}
                  />
                )}
              </FormField>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <span>
                Active source:{" "}
                <strong className="text-foreground">
                  {summary.source === "database"
                    ? "Super Admin Database"
                    : summary.source === "environment"
                      ? "Environment Variables"
                      : "None"}
                </strong>
              </span>
            </p>
            <Button type="submit" loading={saving}>
              Save Razorpay Settings
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
