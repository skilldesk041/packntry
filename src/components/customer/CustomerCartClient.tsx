"use client";

import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatINR } from "@/lib/utils";

export function CustomerCartClient() {
  const { items, subtotalInr, updateQty, removeItem, clearCart } = useCustomerCart();

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-12">
          <EmptyState
            title="Your Cart is Empty"
            description="Browse products inside the Customer Portal and add items to proceed to checkout."
            action={
              <Link href="/customer/products">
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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Cart Items ({items.length})</CardTitle>
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-medium text-danger hover:underline"
          >
            Clear Cart
          </button>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {items.map((item) => (
              <li
                key={item.productId}
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-foreground">{item.name}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {formatINR(item.priceInr.toFixed(2))} each
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Decrease quantity for ${item.name}`}
                    onClick={() => updateQty(item.productId, item.quantity - 1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border hover:bg-muted-surface"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase quantity for ${item.name}`}
                    onClick={() => updateQty(item.productId, item.quantity + 1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border hover:bg-muted-surface"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="w-24 text-right text-sm font-bold tabular-nums text-foreground">
                    {formatINR((item.priceInr * item.quantity).toFixed(2))}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => removeItem(item.productId)}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-muted-surface hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Order Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-semibold tabular-nums text-foreground">
              {formatINR(subtotalInr.toFixed(2))}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-3 text-base font-bold">
            <span>Total</span>
            <span className="tabular-nums text-brand-primary">
              {formatINR(subtotalInr.toFixed(2))}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Final payable amount is recalculated and verified on the server before Razorpay payment.
          </p>
          <Link href="/customer/checkout" className="block">
            <Button fullWidth>Proceed to Checkout</Button>
          </Link>
          <Link href="/customer/products" className="block">
            <Button variant="outline" fullWidth>
              Continue Shopping
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
