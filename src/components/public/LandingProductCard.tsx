"use client";

import { Check, Heart, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { QuickLoginModal } from "@/components/auth/QuickLoginModal";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { ProductImage } from "@/components/shared/ProductImage";
import { cn, formatINR } from "@/lib/utils";
import type { PublicProductSummary } from "@/modules/commerce/public-catalogue";

export function LandingProductCard({
  product,
  initialWishlisted = false,
}: {
  product: PublicProductSummary;
  initialWishlisted?: boolean;
}) {
  const { addItem } = useCustomerCart();
  const [added, setAdded] = useState(false);
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  const firstImage = product.images[0];
  const numericPrice = Number(product.publicPriceInr ?? 0);
  const hasOnlinePrice = Number.isFinite(numericPrice) && numericPrice > 0;
  const firstVariant = product.variants[0]?.trim() || product.packagingInfo?.trim() || null;

  function handleAddToCart() {
    if (!hasOnlinePrice) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        priceInr: numericPrice,
        imageUrl: firstImage?.url ?? null,
      },
      1
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  }

  async function handleToggleWishlist() {
    if (wishlistBusy) return;
    setWishlistBusy(true);
    try {
      const res = await fetch("/api/customer/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id }),
      });
      if (res.status === 401) {
        setLoginOpen(true);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as { data?: { added?: boolean; wishlisted?: boolean } };
        const nextState =
          typeof json.data?.added === "boolean"
            ? json.data.added
            : typeof json.data?.wishlisted === "boolean"
              ? json.data.wishlisted
              : !wishlisted;
        setWishlisted(nextState);
      }
    } catch {
      // keep existing state on network error
    } finally {
      setWishlistBusy(false);
    }
  }

  return (
    <>
      <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-[#E2E8E5] bg-white transition-[border-color,box-shadow] duration-200 hover:border-[#075532] hover:shadow-sm">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F6F8F7]">
          <Link
            href={`/products/${encodeURIComponent(product.slug)}`}
            className="block h-full w-full"
          >
            <ProductImage
              src={firstImage?.url}
              alt={firstImage?.alt || product.name}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1440px) 20vw, 220px"
              className="transition-transform duration-200 group-hover:scale-[1.03]"
            />
          </Link>

          <button
            type="button"
            onClick={handleToggleWishlist}
            disabled={wishlistBusy}
            aria-label={
              wishlisted
                ? `Remove ${product.name} from wishlist`
                : `Save ${product.name} to wishlist`
            }
            aria-pressed={wishlisted}
            className={cn(
              "absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E2E8E5] bg-white/95 transition-colors hover:border-[#075532]",
              wishlisted ? "text-rose-600" : "text-[#667085] hover:text-rose-600"
            )}
          >
            <Heart className={cn("h-3.5 w-3.5", wishlisted && "fill-current")} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-between p-3">
          <div>
            <Link href={`/products/${encodeURIComponent(product.slug)}`}>
              <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#101828] transition-colors group-hover:text-[#075532]">
                {product.name}
              </h3>
            </Link>
            <p className="mt-0.5 truncate text-[11px] text-[#667085]">
              {firstVariant ?? product.categoryName}
            </p>
          </div>

          <div className="mt-2.5 space-y-2">
            <div>
              {hasOnlinePrice ? (
                <p className="tabular-nums text-[15px] font-bold text-[#101828]">
                  {formatINR(numericPrice.toFixed(2))}
                  {product.packagingInfo ? (
                    <span className="ml-1 text-[11px] font-normal text-[#667085]">
                      / {product.packagingInfo.length > 14 ? "Pack" : product.packagingInfo}
                    </span>
                  ) : null}
                </p>
              ) : (
                <p className="text-xs font-medium text-[#667085]">Quote on enquiry</p>
              )}
            </div>

            {hasOnlinePrice ? (
              <button
                type="button"
                onClick={handleAddToCart}
                className={cn(
                  "inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors",
                  added
                    ? "bg-[#E8F5EC] text-[#075532] border border-[#075532]/30"
                    : "bg-[#075532] text-white hover:bg-[#086B3E]"
                )}
              >
                {added ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Added to Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add to Cart</span>
                  </>
                )}
              </button>
            ) : (
              <Link
                href="/business"
                className="inline-flex h-8 w-full items-center justify-center rounded-md border border-[#075532] bg-white text-xs font-semibold text-[#075532] transition-colors hover:bg-[#E8F5EC]"
              >
                Request Quote
              </Link>
            )}
          </div>
        </div>
      </article>

      <QuickLoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        redirectTo="/customer/wishlist"
        title="Sign in to save wishlist items"
        description={`Continue with Google or your customer account to save ${product.name} to your wishlist.`}
      />
    </>
  );
}
