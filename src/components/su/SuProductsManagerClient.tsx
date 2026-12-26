"use client";

import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
  status: string;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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

export function SuProductsManagerClient({ categories }: { categories: CategoryOption[] }) {
  const router = useRouter();
  const [showCatForm, setShowCatForm] = useState(false);
  const [showProdForm, setShowProdForm] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Category state
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDesc, setCatDesc] = useState("");

  // Product state
  const [prodName, setProdName] = useState("");
  const [prodSlug, setProdSlug] = useState("");
  const [prodCatId, setProdCatId] = useState(categories[0]?.id ?? "");
  const [prodPrice, setProdPrice] = useState("");
  const [prodShort, setProdShort] = useState("");
  const [prodDesc, setProdDesc] = useState("");

  async function handleCreateCategory(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/su/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "category",
          payload: {
            name: catName.trim(),
            slug: (catSlug.trim() || slugify(catName)).toLowerCase(),
            description: catDesc.trim() || undefined,
            status: "published",
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(extractApiError(data, res.status));
      setMessage(`Category "${catName}" created & published!`);
      setCatName("");
      setCatSlug("");
      setCatDesc("");
      setShowCatForm(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateProduct(e: FormEvent) {
    e.preventDefault();
    if (!prodCatId) {
      setError("Create or select a public category first.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/su/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "product",
          payload: {
            categoryId: prodCatId,
            name: prodName.trim(),
            slug: (prodSlug.trim() || slugify(prodName)).toLowerCase(),
            shortDescription: prodShort.trim(),
            description: prodDesc.trim(),
            publicPriceInr: prodPrice.trim() || "",
            status: "published",
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(extractApiError(data, res.status));
      setMessage(`Product "${prodName}" published to website (/products)!`);
      setProdName("");
      setProdSlug("");
      setProdPrice("");
      setProdShort("");
      setProdDesc("");
      setShowProdForm(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish product.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() => {
            setShowProdForm((v) => !v);
            setShowCatForm(false);
          }}
          leftIcon={showProdForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        >
          {showProdForm ? "Close Product Form" : "Add & Publish Product"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setShowCatForm((v) => !v);
            setShowProdForm(false);
          }}
          leftIcon={showCatForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        >
          {showCatForm ? "Close Category Form" : "Add Public Category"}
        </Button>
      </div>

      {message && (
        <InlineAlert variant="success" title="Published">
          {message}
        </InlineAlert>
      )}
      {error && (
        <InlineAlert variant="error" title="Error">
          {error}
        </InlineAlert>
      )}

      {showCatForm && (
        <Card>
          <CardHeader>
            <CardTitle>Create Public Category</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateCategory} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Category Name" required>
                {(props) => (
                  <Input
                    {...props}
                    placeholder="e.g. Paper Plates"
                    value={catName}
                    onChange={(e) => {
                      setCatName(e.target.value);
                      setCatSlug(slugify(e.target.value));
                    }}
                    required
                  />
                )}
              </FormField>
              <FormField label="Slug" required>
                {(props) => (
                  <Input
                    {...props}
                    placeholder="paper-plates"
                    value={catSlug}
                    onChange={(e) => setCatSlug(e.target.value.toLowerCase())}
                    required
                  />
                )}
              </FormField>
              <div className="sm:col-span-2">
                <FormField label="Description">
                  {(props) => (
                    <Input
                      {...props}
                      placeholder="Short category description"
                      value={catDesc}
                      onChange={(e) => setCatDesc(e.target.value)}
                    />
                  )}
                </FormField>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" size="sm" loading={busy}>
                  Save &amp; Publish Category
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {showProdForm && (
        <Card>
          <CardHeader>
            <CardTitle>Create &amp; Publish Public Product</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateProduct} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Product Name" required>
                {(props) => (
                  <Input
                    {...props}
                    placeholder="e.g. 9-Inch Biodegradable Paper Plate"
                    value={prodName}
                    onChange={(e) => {
                      setProdName(e.target.value);
                      setProdSlug(slugify(e.target.value));
                    }}
                    required
                  />
                )}
              </FormField>
              <FormField label="Slug" required>
                {(props) => (
                  <Input
                    {...props}
                    placeholder="9-inch-biodegradable-paper-plate"
                    value={prodSlug}
                    onChange={(e) => setProdSlug(e.target.value.toLowerCase())}
                    required
                  />
                )}
              </FormField>
              <FormField label="Category" required>
                {(props) => (
                  <select
                    {...props}
                    value={prodCatId}
                    onChange={(e) => setProdCatId(e.target.value)}
                    required
                    className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-foreground"
                  >
                    <option value="">Select category...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>
              <FormField label="Public Price (INR)">
                {(props) => (
                  <Input
                    {...props}
                    inputMode="decimal"
                    placeholder="e.g. 120.00"
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                  />
                )}
              </FormField>
              <div className="sm:col-span-2">
                <FormField label="Short Description" required>
                  {(props) => (
                    <Input
                      {...props}
                      placeholder="Shown on product listing cards"
                      value={prodShort}
                      onChange={(e) => setProdShort(e.target.value)}
                      required
                    />
                  )}
                </FormField>
              </div>
              <div className="sm:col-span-2">
                <FormField label="Full Description" required>
                  {(props) => (
                    <textarea
                      {...props}
                      rows={3}
                      placeholder="Detailed product information (min 10 characters)"
                      value={prodDesc}
                      onChange={(e) => setProdDesc(e.target.value)}
                      required
                      className="w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2 text-sm text-foreground"
                    />
                  )}
                </FormField>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" size="sm" loading={busy}>
                  Publish to Website
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
