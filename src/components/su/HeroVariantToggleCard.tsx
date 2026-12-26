"use client";

import { LayoutTemplate } from "lucide-react";
import { useState } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

type HeroVariant = "marketplace" | "classic";

export function HeroVariantToggleCard({ initialVariant }: { initialVariant: HeroVariant }) {
  const [variant, setVariant] = useState<HeroVariant>(initialVariant);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSelect(nextVariant: HeroVariant) {
    if (nextVariant === variant) return;
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/su/settings/hero-variant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variant: nextVariant }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        variant?: HeroVariant;
        error?: { message?: string };
      };
      if (!res.ok || !json.ok || !json.variant) {
        throw new Error(json.error?.message || "Failed to update homepage hero section.");
      }
      setVariant(json.variant);
      setMessage({
        type: "success",
        text:
          json.variant === "classic"
            ? "Classic Brand Hero (previous) is now active on the homepage."
            : "Marketplace Hero (new 3-column layout) is now active on the homepage.",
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
            <LayoutTemplate className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="text-base">Homepage Hero Section</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Switch between the new 3-column Marketplace Hero and the previous Classic Brand Hero
              on the homepage.
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
          {variant === "classic" ? "Classic" : "Marketplace"}
        </span>
      </CardHeader>
      <CardContent className="space-y-3">
        {message && (
          <InlineAlert variant={message.type === "success" ? "success" : "error"}>
            {message.text}
          </InlineAlert>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            className={`rounded-lg border p-3 ${
              variant === "marketplace"
                ? "border-brand-primary bg-brand-light-green/40"
                : "border-border bg-background"
            }`}
          >
            <p className="text-sm font-semibold text-foreground">Marketplace Hero (New)</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Left category sidebar, promotional slider, right bulk &amp; custom-print cards, and
              service highlights strip.
            </p>
            <Button
              size="sm"
              className="mt-3"
              variant={variant === "marketplace" ? "primary" : "outline"}
              loading={saving && variant !== "marketplace"}
              disabled={variant === "marketplace" || saving}
              onClick={() => handleSelect("marketplace")}
            >
              {variant === "marketplace" ? "Active" : "Enable Marketplace Hero"}
            </Button>
          </div>

          <div
            className={`rounded-lg border p-3 ${
              variant === "classic"
                ? "border-brand-primary bg-brand-light-green/40"
                : "border-border bg-background"
            }`}
          >
            <p className="text-sm font-semibold text-foreground">Classic Brand Hero (Previous)</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Dark forest green brand hero with value proposition strip and packaging use-case
              carousel.
            </p>
            <Button
              size="sm"
              className="mt-3"
              variant={variant === "classic" ? "primary" : "outline"}
              loading={saving && variant !== "classic"}
              disabled={variant === "classic" || saving}
              onClick={() => handleSelect("classic")}
            >
              {variant === "classic" ? "Active" : "Enable Classic Hero"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
