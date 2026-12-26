"use client";

import { Smartphone } from "lucide-react";
import { useState } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export function MobileDockToggleCard({ initialEnabled }: { initialEnabled: boolean }) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleToggle(nextValue: boolean) {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/su/settings/floating-dock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: nextValue }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        enabled?: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error?.message || "Failed to update mobile floating dock setting.");
      }
      setEnabled(Boolean(json.enabled));
      setMessage({
        type: "success",
        text: json.enabled
          ? "Mobile Floating Dock is now ON for public pages."
          : "Mobile Floating Dock is now OFF for public pages.",
      });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Unable to update setting.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-light-green text-brand-primary">
            <Smartphone className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="text-base">Mobile Floating Dock</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Show or hide the bottom floating navigation dock on phone screens across the public
              website.
            </p>
          </div>
        </div>
        <span
          className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
            enabled
              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
              : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
          }`}
        >
          {enabled ? "ON" : "OFF"}
        </span>
      </CardHeader>
      <CardContent className="space-y-3">
        {message && (
          <InlineAlert variant={message.type === "success" ? "success" : "error"}>
            {message.text}
          </InlineAlert>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={enabled ? "outline" : "primary"}
            loading={saving}
            disabled={enabled}
            onClick={() => handleToggle(true)}
          >
            Turn ON
          </Button>
          <Button
            size="sm"
            variant={enabled ? "primary" : "outline"}
            loading={saving}
            disabled={!enabled}
            onClick={() => handleToggle(false)}
          >
            Turn OFF
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
