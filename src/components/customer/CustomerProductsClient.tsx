"use client";

import { Check, Heart, Package, Search, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { EmptyState } from "@/components/feedback/Feedback";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatINR } from "@/lib/utils";

export interface CustomerProductItem {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  publicPriceInr: string | null;
  categoryName: string;
  imageUrl: string | null;
}

export function CustomerProductsClient({ products }: { products: CustomerProductItem[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") ?? "";
  const { addItem, itemCount } = useCustomerCart();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc">("featured");
  const [addedId, setAddedId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) set.add(p.categoryName);
    return Array.from(set).sort();
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (
        selectedCategory &&
        p.categoryName.toLowerCase() !== selectedCategory.toLowerCase() &&
        !p.categoryName.toLowerCase().replace(/\s+/g, "-").includes(selectedCategory.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q)
      );
    });

    if (sortBy === "price_asc") {
      return [...list].sort(
        (a, b) => Number(a.publicPriceInr ?? 9e9) - Number(b.publicPriceInr ?? 9e9)
      );
    }
    if (sortBy === "price_desc") {
      return [...list].sort(
        (a, b) => Number(b.publicPriceInr ?? 0) - Number(a.publicPriceInr ?? 0)
      );
    }
    return list;
  }, [products, search, selectedCategory, sortBy]);

  async function handleToggleWishlist(productId: string) {
    try {
      const res = await fetch("/api/customer/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (!res.ok) return;
      const json = (await res.json().catch(() => ({}))) as { data?: { saved?: boolean } };
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (json.data?.saved) next.add(productId);
        else next.delete(productId);
        return next;
      });
    } catch {
      // ignore network error
    }
  }

  function handleAdd(p: CustomerProductItem) {
    const price = Number(p.publicPriceInr ?? 0);
    if (!Number.isFinite(price) || price <= 0) return;
    addItem({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      priceInr: price,
      imageUrl: p.imageUrl,
    });
    setAddedId(p.id);
    setTimeout(() => setAddedId((prev) => (prev === p.id ? null : prev)), 1500);
  }

  function handleBuyNow(p: CustomerProductItem) {
    const price = Number(p.publicPriceInr ?? 0);
    if (!Number.isFinite(price) || price <= 0) return;
    addItem({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      priceInr: price,
      imageUrl: p.imageUrl,
    });
    router.push("/customer/checkout");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative w-full max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              placeholder="Search products or categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          {categories.length > 0 && (
            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-10 rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-foreground"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}
          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "featured" | "price_asc" | "price_desc")}
            className="h-10 rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-foreground"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
        <Link href="/customer/cart">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ShoppingCart className="h-4 w-4" aria-hidden="true" />}
          >
            Cart ({itemCount})
          </Button>
        </Link>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              title="No Published Products Found"
              description="Products added and published from the Factory Portal (/factory/products/new) appear here automatically."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const price = Number(p.publicPriceInr ?? 0);
            const hasPrice = Number.isFinite(price) && price > 0;
            const justAdded = addedId === p.id;

            return (
              <Card key={p.id} className="flex h-full flex-col overflow-hidden">
                <div className="relative flex h-40 items-center justify-center bg-muted-surface">
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                  ) : (
                    <Package className="h-10 w-10 text-muted-foreground/60" aria-hidden="true" />
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleWishlist(p.id)}
                    aria-label={
                      savedIds.has(p.id)
                        ? `Remove ${p.name} from wishlist`
                        : `Save ${p.name} to wishlist`
                    }
                    className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface/90 text-muted-foreground transition-colors hover:text-danger"
                  >
                    <Heart
                      className={`h-4 w-4 ${savedIds.has(p.id) ? "fill-danger text-danger" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
                <CardHeader className="pb-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-primary">
                    {p.categoryName}
                  </p>
                  <CardTitle className="line-clamp-1 text-base">{p.name}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <p className="line-clamp-2 text-xs text-muted-foreground">{p.shortDescription}</p>
                  <div className="space-y-3">
                    <p className="text-lg font-bold text-foreground tabular-nums">
                      {hasPrice ? formatINR(p.publicPriceInr) : "Request Quote"}
                    </p>
                    {hasPrice ? (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleAdd(p)}
                          leftIcon={
                            justAdded ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                            ) : (
                              <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                            )
                          }
                        >
                          {justAdded ? "Added" : "Add to Cart"}
                        </Button>
                        <Button size="sm" className="flex-1" onClick={() => handleBuyNow(p)}>
                          Buy Now
                        </Button>
                      </div>
                    ) : (
                      <Link href="/customer/enquiries" className="block">
                        <Button size="sm" variant="outline" fullWidth>
                          Request Bulk Quote
                        </Button>
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
