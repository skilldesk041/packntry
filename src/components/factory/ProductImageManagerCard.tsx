"use client";

import { ArrowDown, ArrowUp, ExternalLink, ImagePlus, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { ProductImage } from "@/components/shared/ProductImage";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export interface ManagedProductImage {
  url: string;
  alt?: string;
}

export function ProductImageManagerCard({
  productId,
  productName,
  publicSlug,
  isPublished,
  initialImages,
}: {
  productId: string;
  productName: string;
  publicSlug: string;
  isPublished: boolean;
  initialImages: ManagedProductImage[];
}) {
  const [images, setImages] = useState<ManagedProductImage[]>(initialImages);
  const [newUrl, setNewUrl] = useState("");
  const [newAlt, setNewAlt] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  function handleAddImage(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const trimmed = newUrl.trim();
    if (!trimmed) {
      setFeedback({ type: "error", text: "Paste a valid image URL first." });
      return;
    }
    if (!trimmed.startsWith("/") && !/^https?:\/\//i.test(trimmed)) {
      setFeedback({
        type: "error",
        text: "Only valid http://, https://, or relative / image URLs are allowed.",
      });
      return;
    }
    if (images.length >= 10) {
      setFeedback({ type: "error", text: "Maximum 10 product images allowed." });
      return;
    }
    setImages((prev) => [...prev, { url: trimmed, alt: newAlt.trim() || productName }]);
    setNewUrl("");
    setNewAlt("");
  }

  function moveImage(index: number, direction: -1 | 1) {
    setImages((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const current = next[index];
      next[index] = next[target];
      next[target] = current;
      return next;
    });
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSave() {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/factory/products/${encodeURIComponent(productId)}/images`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        images?: ManagedProductImage[];
        error?: { message?: string };
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error?.message || "Failed to save product images.");
      }
      if (Array.isArray(json.images)) {
        setImages(json.images);
      }
      setFeedback({
        type: "success",
        text: "Product images saved! They are now live on the website.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Unable to save images.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="text-base">Product Gallery &amp; Image Links</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Add multiple image links (up to 10). The first image is used as the primary image; the
            public product page auto-scrolls &amp; supports swipe when multiple images exist.
          </p>
        </div>
        {isPublished && (
          <Link
            href={`/products/${encodeURIComponent(publicSlug)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline"
          >
            <span>View Live Page</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {!isPublished && (
          <InlineAlert variant="warning">
            Click <strong>Publish to Website</strong> above first so this product exists in the
            public catalogue, then save your gallery image links here.
          </InlineAlert>
        )}

        {feedback && (
          <InlineAlert variant={feedback.type === "success" ? "success" : "error"}>
            {feedback.text}
          </InlineAlert>
        )}

        {/* Add Image URL Form */}
        <form onSubmit={handleAddImage} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <input
            type="url"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            placeholder="Paste image link (https://...)"
            aria-label="Product image URL"
            className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-brand-primary focus:outline-none sm:col-span-6"
          />
          <input
            type="text"
            value={newAlt}
            onChange={(e) => setNewAlt(e.target.value)}
            placeholder="Alt label (optional)"
            aria-label="Image alt text"
            className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-brand-primary focus:outline-none sm:col-span-3"
          />
          <Button type="submit" variant="outline" className="h-10 gap-1.5 sm:col-span-3">
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span>Add Link</span>
          </Button>
        </form>

        {/* Image List */}
        {images.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-muted-surface/40 px-4 py-6 text-center text-xs text-muted-foreground">
            No images added yet. Paste an image link above and click <strong>Add Link</strong>.
          </div>
        ) : (
          <ul className="space-y-2.5">
            {images.map((img, idx) => (
              <li
                key={`${img.url}-${idx}`}
                className="flex items-center gap-3 rounded-lg border border-border bg-white p-2.5"
              >
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md border border-border bg-[#F6F8F7]">
                  <ProductImage src={img.url} alt={img.alt || productName} sizes="56px" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                      {idx === 0 ? "Primary" : `Image ${idx + 1}`}
                    </span>
                    <p className="truncate text-xs font-medium text-foreground">
                      {img.alt || productName}
                    </p>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{img.url}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveImage(idx, -1)}
                    aria-label="Move image up"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-muted-surface hover:text-foreground disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1}
                    onClick={() => moveImage(idx, 1)}
                    aria-label="Move image down"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-muted-surface hover:text-foreground disabled:opacity-40"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    aria-label="Remove image"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="flex justify-end border-t border-border pt-3">
          <Button
            type="button"
            loading={saving}
            disabled={!isPublished}
            onClick={handleSave}
            className="gap-1.5"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>Save Images</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
