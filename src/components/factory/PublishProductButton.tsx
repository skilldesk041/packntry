"use client";

import { ExternalLink, Globe } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

export function PublishProductButton({ productId }: { productId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [slug, setSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handlePublish() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "publish_public",
          payload: { productId },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        slug?: string;
        error?: { message?: string } | string;
      };
      if (!res.ok) {
        const msg =
          typeof data.error === "string"
            ? data.error
            : data.error?.message || `Failed (${res.status})`;
        throw new Error(msg);
      }
      setSlug(data.slug ?? null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish product.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          size="sm"
          loading={busy}
          onClick={handlePublish}
          leftIcon={<Globe className="h-4 w-4" aria-hidden="true" />}
        >
          {slug ? "Synced to Website" : "Publish / Sync to Website"}
        </Button>
        {slug && (
          <Link
            href={`/products/${slug}`}
            target="_blank"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary underline"
          >
            <span>View Live Page</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        )}
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
