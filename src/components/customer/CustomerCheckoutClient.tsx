"use client";

import { CheckCircle2, CreditCard, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatINR } from "@/lib/utils";

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (response: RazorpayResponse) => void;
  modal?: { ondismiss?: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CustomerCheckoutClient({
  defaultName,
  userEmail,
  razorpayReady,
  razorpayMode,
}: {
  defaultName: string;
  userEmail: string;
  razorpayReady: boolean;
  razorpayMode: "test" | "live";
}) {
  const { items, subtotalInr, clearCart } = useCustomerCart();
  const [customerName, setCustomerName] = useState(defaultName);
  const [phone, setPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ orderNumber: string; paymentId: string } | null>(null);

  if (success) {
    return (
      <Card>
        <CardContent className="space-y-4 py-10 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" aria-hidden="true" />
          <h2 className="text-xl font-bold text-foreground">Payment Successful!</h2>
          <p className="text-sm text-muted-foreground">
            Your order <strong className="font-mono text-foreground">{success.orderNumber}</strong>{" "}
            has been confirmed.
          </p>
          <p className="font-mono text-xs text-muted-foreground">
            Razorpay Payment ID: {success.paymentId}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/customer/orders">
              <Button>View My Orders</Button>
            </Link>
            <Link href="/customer/products">
              <Button variant="outline">Browse More Products</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-12">
          <EmptyState
            title="No Items to Checkout"
            description="Add products from Browse Products before checking out."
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

  async function handlePay(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error("Unable to load Razorpay Checkout script. Check your internet connection.");
      }

      const orderRes = await fetch("/api/customer/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          customerName: customerName.trim(),
          phone: phone.trim(),
          shippingAddress: shippingAddress.trim(),
        }),
      });
      const orderData = (await orderRes.json().catch(() => ({}))) as {
        keyId?: string;
        razorpayOrderId?: string;
        amountPaise?: number;
        currency?: string;
        orderNumber?: string;
        prefill?: { name: string; email: string; contact: string };
        error?: { message?: string } | string;
      };

      if (!orderRes.ok || !orderData.razorpayOrderId || !orderData.keyId) {
        const msg =
          typeof orderData.error === "string"
            ? orderData.error
            : orderData.error?.message || `Checkout failed (${orderRes.status}).`;
        throw new Error(msg);
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amountPaise ?? 0,
        currency: orderData.currency ?? "INR",
        name: "Packntry",
        description: `Order ${orderData.orderNumber}`,
        order_id: orderData.razorpayOrderId,
        prefill: orderData.prefill ?? { name: customerName, email: userEmail, contact: phone },
        theme: { color: "#14532d" },
        modal: {
          ondismiss: () => setBusy(false),
        },
        handler: async (response: RazorpayResponse) => {
          try {
            const verifyRes = await fetch("/api/customer/checkout/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...response,
                orderNumber: orderData.orderNumber,
              }),
            });
            const verifyData = (await verifyRes.json().catch(() => ({}))) as {
              ok?: boolean;
              orderNumber?: string;
              paymentId?: string;
              error?: { message?: string } | string;
            };
            if (!verifyRes.ok || !verifyData.ok) {
              const msg =
                typeof verifyData.error === "string"
                  ? verifyData.error
                  : verifyData.error?.message || "Payment verification failed.";
              throw new Error(msg);
            }
            clearCart();
            setSuccess({
              orderNumber: verifyData.orderNumber ?? orderData.orderNumber ?? "",
              paymentId: verifyData.paymentId ?? response.razorpay_payment_id,
            });
          } catch (err) {
            setError(err instanceof Error ? err.message : "Payment verification failed.");
          } finally {
            setBusy(false);
          }
        },
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {!razorpayReady && (
        <InlineAlert variant="warning" title="Razorpay Not Configured Yet">
          Online payments are waiting for Razorpay credentials. Ask the Super Admin to save the
          Razorpay Key ID and Key Secret in <span className="font-mono">/su/integrations</span>.
        </InlineAlert>
      )}
      {error && (
        <InlineAlert variant="error" title="Checkout Error">
          {error}
        </InlineAlert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Delivery &amp; Payment Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePay} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Full Name" required>
                  {(props) => (
                    <Input
                      {...props}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required
                    />
                  )}
                </FormField>
                <FormField label="Mobile Number" required>
                  {(props) => (
                    <Input
                      {...props}
                      type="tel"
                      placeholder="10-digit mobile number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  )}
                </FormField>
              </div>
              <FormField label="Shipping Address (with PIN Code)" required>
                {(props) => (
                  <textarea
                    {...props}
                    rows={3}
                    placeholder="Street, Area, City, State, PIN code"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    required
                    className="w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2 text-sm text-foreground"
                  />
                )}
              </FormField>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>
                    Secured by Razorpay ({razorpayReady ? razorpayMode.toUpperCase() : "Pending"})
                  </span>
                </p>
                <Button
                  type="submit"
                  loading={busy}
                  disabled={!razorpayReady}
                  leftIcon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
                >
                  Pay {formatINR(subtotalInr.toFixed(2))}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li key={item.productId} className="flex justify-between gap-2 py-2">
                  <span className="truncate text-foreground">
                    {item.name} × {item.quantity}
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {formatINR((item.priceInr * item.quantity).toFixed(2))}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex justify-between border-t border-border pt-3 text-base font-bold">
              <span>Payable Total</span>
              <span className="tabular-nums text-brand-primary">
                {formatINR(subtotalInr.toFixed(2))}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
