"use client";

import { ArrowRight, Heart, Minus, Package, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { QuickLoginModal } from "@/components/auth/QuickLoginModal";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getClientCustomerSession } from "@/lib/customer-session-client";
import { formatINR } from "@/lib/utils";

export function CustomerCartClient() {
  const router = useRouter();
  const { items, itemCount, subtotalInr, updateQty, removeItem, clearCart } = useCustomerCart();
  const [wishlistMsg, setWishlistMsg] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(false);
  const [quickLoginOpen, setQuickLoginOpen] = useState(false);

  async function handleProceedToCheckout() {
    setCheckingAuth(true);
    try {
      const state = await getClientCustomerSession({ force: true });
      if (state.authenticated) {
        router.push("/customer/checkout");
        return;
      }
      setQuickLoginOpen(true);
    } catch {
      setQuickLoginOpen(true);
    } finally {
      setCheckingAuth(false);
    }
  }

  async function handleMoveToWishlist(productId: string) {
    setWishlistMsg(null);
    try {
      const res = await fetch("/api/customer/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (res.status === 401 || res.status === 403) {
        setWishlistMsg("Sign in to move items to your wishlist.");
        return;
      }
      if (res.ok) {
        removeItem(productId);
        setWishlistMsg("Moved item to your wishlist.");
      }
    } catch {
      setWishlistMsg("Unable to update wishlist right now.");
    }
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-14">
          <EmptyState
            title="Your Cart is Empty"
            description="Browse published Packntry packaging products and add items to proceed to checkout."
            action={
              <Link href="/products">
                <Button leftIcon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}>
                  Browse Products
                </Button>
              </Link>
            }
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left (~70%): Cart Table */}
      <div className="lg:col-span-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <ShoppingBag className="h-5 w-5 text-[#0E5A36]" aria-hidden="true" />
              <span>
                My Cart ({items.length} {items.length === 1 ? "Item" : "Items"})
              </span>
            </CardTitle>
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-medium text-rose-600 hover:underline"
            >
              Clear Cart
            </button>
          </CardHeader>
          <CardContent className="space-y-2">
            {wishlistMsg && (
              <p className="rounded-md bg-muted-surface px-3 py-2 text-xs text-muted-foreground">
                {wishlistMsg}
              </p>
            )}

            <div className="hidden border-b border-border pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground sm:grid sm:grid-cols-12 sm:gap-3">
              <span className="col-span-5">Product</span>
              <span className="col-span-2 text-right">Price</span>
              <span className="col-span-2 text-center">Quantity</span>
              <span className="col-span-2 text-right">Total</span>
              <span className="col-span-1 text-right">Act</span>
            </div>

            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li
                  key={item.productId}
                  className="grid grid-cols-1 items-center gap-3 py-4 sm:grid-cols-12"
                >
                  {/* Product thumbnail + name */}
                  <div className="flex min-w-0 items-center gap-3 sm:col-span-5">
                    <Link
                      href={`/products/${encodeURIComponent(item.slug)}`}
                      className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-[#F8FAF8]"
                    >
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <Package className="h-6 w-6 text-muted-foreground/60" aria-hidden="true" />
                      )}
                    </Link>
                    <div className="min-w-0">
                      <Link
                        href={`/products/${encodeURIComponent(item.slug)}`}
                        className="line-clamp-2 text-sm font-semibold text-foreground hover:text-[#0E5A36]"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleMoveToWishlist(item.productId)}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-[#0E5A36]"
                      >
                        <Heart className="h-3 w-3" aria-hidden="true" />
                        <span>Move to Wishlist</span>
                      </button>
                    </div>
                  </div>

                  {/* Unit Price */}
                  <div className="flex items-center justify-between text-xs sm:col-span-2 sm:justify-end">
                    <span className="text-muted-foreground sm:hidden">Unit Price</span>
                    <span className="font-medium tabular-nums text-foreground">
                      {formatINR(item.priceInr.toFixed(2))}
                    </span>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center justify-between sm:col-span-2 sm:justify-center">
                    <span className="text-xs text-muted-foreground sm:hidden">Quantity</span>
                    <div className="inline-flex h-8 items-center rounded-md border border-border bg-white">
                      <button
                        type="button"
                        aria-label={`Decrease quantity for ${item.name}`}
                        onClick={() => updateQty(item.productId, item.quantity - 1)}
                        className="inline-flex h-full w-7 items-center justify-center hover:bg-muted-surface"
                      >
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity for ${item.name}`}
                        onClick={() => updateQty(item.productId, item.quantity + 1)}
                        className="inline-flex h-full w-7 items-center justify-center hover:bg-muted-surface"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Line Total */}
                  <div className="flex items-center justify-between sm:col-span-2 sm:justify-end">
                    <span className="text-xs text-muted-foreground sm:hidden">Subtotal</span>
                    <span className="text-sm font-bold tabular-nums text-foreground">
                      {formatINR((item.priceInr * item.quantity).toFixed(2))}
                    </span>
                  </div>

                  {/* Remove */}
                  <div className="flex justify-end sm:col-span-1">
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeItem(item.productId)}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Right (~30%): Sticky Order Summary */}
      <div className="lg:col-span-4">
        <Card className="lg:sticky lg:top-24">
          <CardHeader>
            <CardTitle className="text-base">Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Subtotal ({itemCount} units)</span>
              <span className="font-semibold tabular-nums text-foreground">
                {formatINR(subtotalInr.toFixed(2))}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Taxes &amp; Shipping</span>
              <span>Calculated at checkout</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3 text-base font-bold">
              <span>Estimated Total</span>
              <span className="tabular-nums text-[#0E5A36]">
                {formatINR(subtotalInr.toFixed(2))}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Final payable amount is recalculated and verified on the server before Razorpay
              payment.
            </p>
            <Button
              type="button"
              fullWidth
              loading={checkingAuth}
              onClick={handleProceedToCheckout}
              className="mt-1 gap-2 bg-[#0E5A36] hover:bg-[#0B472B]"
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              Proceed to Checkout
            </Button>
            <Link href="/products" className="block">
              <Button variant="outline" fullWidth>
                Continue Shopping
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
      <QuickLoginModal
        open={quickLoginOpen}
        onClose={() => setQuickLoginOpen(false)}
        redirectTo="/customer/checkout"
        title="Quick Sign In to Checkout"
        description="Continue with Google to instantly create your Packntry account and place your order. Your cart items are saved."
      />
    </div>
  );
}
