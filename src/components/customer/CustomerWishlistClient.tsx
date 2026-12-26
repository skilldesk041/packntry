"use client";

import { Package, ShoppingCart, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatINR } from "@/lib/utils";

export interface WishlistItemRecord {
  wishlistId: string;
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  publicPriceInr: string | null;
  categoryName: string;
  imageUrl: string | null;
}

export function CustomerWishlistClient({ initialItems }: { initialItems: WishlistItemRecord[] }) {
  const [items, setItems] = useState(initialItems);
  const { addItem } = useCustomerCart();

  async function handleRemove(productId: string) {
    const res = await fetch("/api/customer/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.id !== productId));
    }
  }

  function handleMoveToCart(item: WishlistItemRecord) {
    const price = Number(item.publicPriceInr ?? 0);
    if (!Number.isFinite(price) || price <= 0) return;
    addItem({
      productId: item.id,
      slug: item.slug,
      name: item.name,
      priceInr: price,
      imageUrl: item.imageUrl,
    });
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-12">
          <EmptyState
            title="Your Wishlist is Empty"
            description="Save products you frequently order to find and reorder them quickly."
            action={
              <Link href="/customer/products">
                <Button>Browse Products</Button>
              </Link>
            }
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const price = Number(item.publicPriceInr ?? 0);
        const hasPrice = Number.isFinite(price) && price > 0;
        return (
          <Card key={item.wishlistId} className="flex flex-col overflow-hidden">
            <div className="flex h-36 items-center justify-center bg-muted-surface">
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
              ) : (
                <Package className="h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
              )}
            </div>
            <CardHeader className="pb-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-primary">
                {item.categoryName}
              </p>
              <CardTitle className="line-clamp-1 text-base">{item.name}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-3">
              <p className="text-lg font-bold tabular-nums text-foreground">
                {hasPrice ? formatINR(item.publicPriceInr) : "Request Quote"}
              </p>
              <div className="flex gap-2">
                {hasPrice ? (
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => handleMoveToCart(item)}
                    leftIcon={<ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Add to Cart
                  </Button>
                ) : (
                  <Link href="/customer/enquiries" className="flex-1">
                    <Button size="sm" variant="outline" fullWidth>
                      Request Quote
                    </Button>
                  </Link>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Remove ${item.name} from wishlist`}
                >
                  <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
