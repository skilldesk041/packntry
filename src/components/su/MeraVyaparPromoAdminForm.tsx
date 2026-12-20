"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  MERA_VYAPAR_PLACEMENTS,
  type MeraVyaparPromotionConfig,
} from "@/modules/commerce/mera-vyapar-promo";

export function MeraVyaparPromoAdminForm({
  initialConfig,
}: {
  initialConfig: MeraVyaparPromotionConfig;
}) {
  const router = useRouter();
  const [isVisible, setIsVisible] = React.useState(initialConfig.isVisible);
  const [showOnCustomerDashboard, setShowOnCustomerDashboard] = React.useState(
    initialConfig.showOnCustomerDashboard
  );
  const [placement, setPlacement] = React.useState(initialConfig.placement);
  const [badgeText, setBadgeText] = React.useState(initialConfig.badgeText);
  const [headline, setHeadline] = React.useState(initialConfig.headline);
  const [description, setDescription] = React.useState(initialConfig.description);
  const [disclaimer, setDisclaimer] = React.useState(initialConfig.disclaimer);
  const [imageUrl, setImageUrl] = React.useState(initialConfig.imageUrl);
  const [registerCtaLabel, setRegisterCtaLabel] = React.useState(initialConfig.registerCtaLabel);
  const [registerUrl, setRegisterUrl] = React.useState(initialConfig.registerUrl);
  const [accessCtaLabel, setAccessCtaLabel] = React.useState(initialConfig.accessCtaLabel);
  const [accessUrl, setAccessUrl] = React.useState(initialConfig.accessUrl);
  const [busy, setBusy] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    setError(null);
    try {
      const res = await fetch("/api/su/cms/mera-vyapar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isVisible,
          showOnCustomerDashboard,
          placement,
          badgeText,
          headline,
          description,
          disclaimer,
          imageUrl,
          registerCtaLabel,
          registerUrl,
          accessCtaLabel,
          accessUrl,
          status: "published",
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to update Mera Vyapar promotion settings.");
        return;
      }
      setStatusMsg("Mera Vyapar promotion configuration published.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-4 md:grid-cols-2">
      <div className="flex flex-wrap items-center gap-6 md:col-span-2">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={isVisible}
            onChange={(e) => setIsVisible(e.target.checked)}
          />
          Show on Public Website
        </label>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={showOnCustomerDashboard}
            onChange={(e) => setShowOnCustomerDashboard(e.target.checked)}
          />
          Show on Customer Dashboard
        </label>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Homepage Placement</span>
          <select
            value={placement}
            onChange={(e) => setPlacement(e.target.value as MeraVyaparPromotionConfig["placement"])}
            className="h-9 rounded-md border border-border bg-background px-2 text-xs"
          >
            {MERA_VYAPAR_PLACEMENTS.map((p) => (
              <option key={p} value={p}>
                {p.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Badge Text</label>
        <input
          required
          value={badgeText}
          onChange={(e) => setBadgeText(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Image URL</label>
        <input
          required
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
        />
      </div>

      <div className="md:col-span-2">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Headline</label>
        <input
          required
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
        />
      </div>

      <div className="md:col-span-2">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Description</label>
        <textarea
          required
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-md border border-border bg-background p-2.5 text-sm"
        />
      </div>

      <div className="md:col-span-2">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Independent Platform Disclaimer
        </label>
        <textarea
          required
          rows={2}
          value={disclaimer}
          onChange={(e) => setDisclaimer(e.target.value)}
          className="w-full rounded-md border border-border bg-background p-2.5 text-sm"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Register CTA Label
        </label>
        <input
          required
          value={registerCtaLabel}
          onChange={(e) => setRegisterCtaLabel(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Register Destination URL (HTTPS)
        </label>
        <input
          required
          type="url"
          value={registerUrl}
          onChange={(e) => setRegisterUrl(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-xs"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Access CTA Label
        </label>
        <input
          required
          value={accessCtaLabel}
          onChange={(e) => setAccessCtaLabel(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Access Destination URL (HTTPS)
        </label>
        <input
          required
          type="url"
          value={accessUrl}
          onChange={(e) => setAccessUrl(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-xs"
        />
      </div>

      <div className="flex items-center gap-4 md:col-span-2">
        <button
          disabled={busy}
          type="submit"
          className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
        >
          {busy ? "Publishing..." : "Save & Publish Promotion"}
        </button>
        {statusMsg && <span className="text-xs font-medium text-emerald-700">{statusMsg}</span>}
        {error && <span className="text-xs font-medium text-red-600">{error}</span>}
      </div>
    </form>
  );
}
