"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  CreditCard,
  MapPin,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { cn, formatINR } from "@/lib/utils";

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

export interface CheckoutSavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

type CheckoutStep = 1 | 2 | 3 | 4;

const STEPS = [
  { num: 1 as const, label: "Address", sub: "Delivery location" },
  { num: 2 as const, label: "Review", sub: "Order summary" },
  { num: 3 as const, label: "Payment", sub: "Pay securely" },
  { num: 4 as const, label: "Confirm", sub: "Order placed" },
];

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

function formatSavedAddress(a: CheckoutSavedAddress): string {
  return [a.addressLine1, a.addressLine2, a.landmark, `${a.city}, ${a.state} - ${a.pincode}`]
    .filter(Boolean)
    .join(", ");
}

export function CustomerCheckoutClient({
  defaultName,
  userEmail,
  razorpayReady,
  razorpayMode,
  savedAddresses = [],
}: {
  defaultName: string;
  userEmail: string;
  razorpayReady: boolean;
  razorpayMode: "test" | "live";
  savedAddresses?: CheckoutSavedAddress[];
}) {
  const { items, itemCount, subtotalInr, clearCart } = useCustomerCart();
  const defaultAddr = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null;

  const [step, setStep] = useState<CheckoutStep>(1);
  const [selectedAddressId, setSelectedAddressId] = useState<string>(defaultAddr?.id ?? "new");
  const [customerName, setCustomerName] = useState(defaultAddr?.recipientName ?? defaultName);
  const [phone, setPhone] = useState(defaultAddr?.phone ?? "");
  const [shippingAddress, setShippingAddress] = useState(
    defaultAddr ? formatSavedAddress(defaultAddr) : ""
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedOrder, setCopiedOrder] = useState(false);
  const [success, setSuccess] = useState<{
    orderNumber: string;
    paymentId: string;
    paidAmount: number;
    confirmedAt: string;
  } | null>(null);

  function selectSavedAddress(addr: CheckoutSavedAddress) {
    setSelectedAddressId(addr.id);
    setCustomerName(addr.recipientName);
    setPhone(addr.phone);
    setShippingAddress(formatSavedAddress(addr));
    setError(null);
  }

  function handleAddressContinue() {
    if (customerName.trim().length < 2) {
      setError("Please enter the recipient's full name.");
      return;
    }
    if (phone.trim().replace(/\D/g, "").length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (shippingAddress.trim().length < 10) {
      setError("Please enter a complete delivery address including PIN code.");
      return;
    }
    setError(null);
    setStep(2);
  }

  async function handlePay() {
    if (busy) return;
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

      const paidAmount = (orderData.amountPaise ?? 0) / 100 || subtotalInr;

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amountPaise ?? 0,
        currency: orderData.currency ?? "INR",
        name: "Packntry",
        description: `Order ${orderData.orderNumber}`,
        order_id: orderData.razorpayOrderId,
        prefill: orderData.prefill ?? { name: customerName, email: userEmail, contact: phone },
        theme: { color: "#0E5A36" },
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
              paidAmount,
              confirmedAt: new Date().toLocaleString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }),
            });
            setStep(4);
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

  function handleCopyOrderId() {
    if (!success?.orderNumber || !navigator.clipboard) return;
    navigator.clipboard.writeText(success.orderNumber).then(() => {
      setCopiedOrder(true);
      setTimeout(() => setCopiedOrder(false), 1800);
    });
  }

  if (success && step === 4) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardContent className="space-y-6 py-10 text-center">
            <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-[#0E5A36] ring-4 ring-emerald-100">
              <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-foreground">Order Confirmed!</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Thank you for your purchase. Your payment has been verified on the server.
              </p>
            </div>

            <div className="mx-auto inline-flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-bold text-foreground">
              <span>Order ID:</span>
              <span className="font-mono">{success.orderNumber}</span>
              <button
                type="button"
                onClick={handleCopyOrderId}
                aria-label="Copy order number"
                className="rounded p-1 text-muted-foreground hover:bg-amber-100 hover:text-foreground"
              >
                {copiedOrder ? (
                  <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-[#F8FAF8] p-4 text-left text-xs sm:grid-cols-4">
              <div>
                <p className="text-muted-foreground">Order Amount</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-foreground">
                  {formatINR(success.paidAmount.toFixed(2))}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Payment Status</p>
                <p className="mt-1 inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Paid (Razorpay)
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Order Date</p>
                <p className="mt-1 font-semibold text-foreground">{success.confirmedAt}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Payment Ref</p>
                <p className="mt-1 truncate font-mono font-semibold text-foreground">
                  {success.paymentId}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/customer/track">
                <Button
                  className="bg-[#0E5A36] hover:bg-[#0B472B]"
                  leftIcon={<Truck className="h-4 w-4" aria-hidden="true" />}
                >
                  Track Order
                </Button>
              </Link>
              <Link href="/customer/orders">
                <Button variant="outline">View Order Details</Button>
              </Link>
              <Link href="/products">
                <Button variant="outline">Continue Shopping</Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="h-fit lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base">What&apos;s Next?</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-4 border-l-2 border-emerald-200 pl-4 text-xs">
              <li className="relative">
                <span className="absolute -left-[22px] top-0.5 h-3 w-3 rounded-full bg-[#0E5A36]" />
                <p className="font-bold text-foreground">Order Placed</p>
                <p className="text-muted-foreground">{success.confirmedAt}</p>
              </li>
              <li className="relative">
                <span className="absolute -left-[22px] top-0.5 h-3 w-3 rounded-full border-2 border-emerald-300 bg-white" />
                <p className="font-semibold text-foreground">Processing</p>
                <p className="text-muted-foreground">Factory will prepare your items</p>
              </li>
              <li className="relative">
                <span className="absolute -left-[22px] top-0.5 h-3 w-3 rounded-full border-2 border-border bg-white" />
                <p className="font-medium text-muted-foreground">Dispatched</p>
                <p className="text-muted-foreground">Tracking updates appear automatically</p>
              </li>
              <li className="relative">
                <span className="absolute -left-[22px] top-0.5 h-3 w-3 rounded-full border-2 border-border bg-white" />
                <p className="font-medium text-muted-foreground">Delivered</p>
                <p className="text-muted-foreground">Confirmation recorded on delivery</p>
              </li>
            </ol>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-12">
          <EmptyState
            title="No Items to Checkout"
            description="Add products from the Packntry catalogue before checking out."
            action={
              <Link href="/products">
                <Button>Browse Products</Button>
              </Link>
            }
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Horizontal Progress Stepper */}
      <nav aria-label="Checkout progress" className="rounded-xl border border-border bg-white p-4">
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STEPS.map((s) => {
            const done = step > s.num;
            const active = step === s.num;
            return (
              <li key={s.num} className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    done || active
                      ? "bg-[#0E5A36] text-white"
                      : "border border-border bg-[#F8FAF8] text-muted-foreground"
                  )}
                >
                  {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : s.num}
                </span>
                <div className="leading-tight">
                  <p
                    className={cn(
                      "text-xs font-bold",
                      active || done ? "text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {s.label}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{s.sub}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </nav>

      {error && (
        <InlineAlert variant="error" title="Checkout Error">
          {error}
        </InlineAlert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Step Area */}
        <div className="lg:col-span-8">
          {step === 1 && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <MapPin className="h-4 w-4 text-[#0E5A36]" aria-hidden="true" />
                  <span>Delivery Address</span>
                </CardTitle>
                <Link
                  href="/customer/addresses"
                  className="text-xs font-semibold text-[#0E5A36] hover:underline"
                >
                  Manage Saved Addresses
                </Link>
              </CardHeader>
              <CardContent className="space-y-4">
                {savedAddresses.length > 0 && (
                  <div className="space-y-2.5">
                    {savedAddresses.map((addr) => {
                      const selected = selectedAddressId === addr.id;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => selectSavedAddress(addr)}
                          className={cn(
                            "w-full rounded-xl border p-4 text-left text-xs transition-colors",
                            selected
                              ? "border-[#0E5A36] bg-[#F2FBF5] ring-1 ring-[#0E5A36]/20"
                              : "border-border bg-white hover:border-[#0E5A36]/50"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-foreground">
                              {addr.label} {addr.isDefault ? "(Default)" : ""}
                            </span>
                            {selected && (
                              <CheckCircle2 className="h-4 w-4 text-[#0E5A36]" aria-hidden="true" />
                            )}
                          </div>
                          <p className="mt-1 font-medium text-foreground">{addr.recipientName}</p>
                          <p className="text-muted-foreground">{formatSavedAddress(addr)}</p>
                          <p className="mt-1 font-mono text-muted-foreground">{addr.phone}</p>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAddressId("new");
                        setCustomerName(defaultName);
                        setPhone("");
                        setShippingAddress("");
                      }}
                      className={cn(
                        "w-full rounded-lg border border-dashed px-4 py-2.5 text-left text-xs font-semibold",
                        selectedAddressId === "new"
                          ? "border-[#0E5A36] bg-emerald-50/40 text-[#0E5A36]"
                          : "border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      + Enter a different delivery address
                    </button>
                  </div>
                )}

                {(savedAddresses.length === 0 || selectedAddressId === "new") && (
                  <div className="space-y-4 pt-2">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <FormField label="Recipient Full Name" required>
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
                    <FormField label="Complete Shipping Address (with 6-digit PIN Code)" required>
                      {(props) => (
                        <textarea
                          {...props}
                          rows={3}
                          placeholder="House/Flat, Street, Area, City, State, PIN Code"
                          value={shippingAddress}
                          onChange={(e) => setShippingAddress(e.target.value)}
                          required
                          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
                        />
                      )}
                    </FormField>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <Button
                    type="button"
                    className="bg-[#0E5A36] hover:bg-[#0B472B]"
                    onClick={handleAddressContinue}
                    rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  >
                    Continue to Review
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {step === 2 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ClipboardCheck className="h-4 w-4 text-[#0E5A36]" aria-hidden="true" />
                  <span>Review Your Order</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-[#F8FAF8] p-4 text-xs">
                  <div>
                    <p className="font-bold text-foreground">{customerName}</p>
                    <p className="mt-1 text-muted-foreground">{shippingAddress}</p>
                    <p className="mt-1 font-mono text-muted-foreground">Phone: {phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="shrink-0 text-xs font-semibold text-[#0E5A36] hover:underline"
                  >
                    Change
                  </button>
                </div>

                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Products ({items.length})
                  </p>
                  <ul className="divide-y divide-border rounded-xl border border-border bg-white">
                    {items.map((item) => (
                      <li key={item.productId} className="flex items-center gap-3 p-3 text-sm">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-[#F8FAF8]">
                          {item.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-contain p-1"
                            />
                          ) : (
                            <Package
                              className="h-5 w-5 text-muted-foreground/60"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-foreground">{item.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatINR(item.priceInr.toFixed(2))} × {item.quantity}
                          </p>
                        </div>
                        <span className="font-bold tabular-nums text-foreground">
                          {formatINR((item.priceInr * item.quantity).toFixed(2))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => setStep(1)}
                    leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                  >
                    Back
                  </Button>
                  <Button
                    className="bg-[#0E5A36] hover:bg-[#0B472B]"
                    onClick={() => setStep(3)}
                    rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  >
                    Proceed to Payment
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {step === 3 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CreditCard className="h-4 w-4 text-[#0E5A36]" aria-hidden="true" />
                  <span>Select Payment Method</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {!razorpayReady && (
                  <InlineAlert variant="warning" title="Razorpay Not Configured Yet">
                    Online payments require active Razorpay credentials managed by the Super Admin
                    in <span className="font-mono">/su/integrations</span>. No payment will be
                    simulated.
                  </InlineAlert>
                )}

                <div className="rounded-xl border border-[#0E5A36] bg-[#F2FBF5] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-foreground">Razorpay Online Payment</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Pay securely via UPI, Credit/Debit Card, Net Banking or Wallets.
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0E5A36] ring-1 ring-emerald-200">
                      {razorpayReady ? `${razorpayMode.toUpperCase()} MODE` : "UNAVAILABLE"}
                    </span>
                  </div>
                </div>

                <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <span>
                    Payments are powered by Packntry&apos;s centralized Razorpay configuration with
                    server-side signature verification.
                  </span>
                </p>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => setStep(2)}
                    leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                  >
                    Back
                  </Button>
                  <Button
                    type="button"
                    loading={busy}
                    disabled={!razorpayReady}
                    onClick={handlePay}
                    className="bg-[#0E5A36] hover:bg-[#0B472B]"
                    leftIcon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
                  >
                    Pay {formatINR(subtotalInr.toFixed(2))} with Razorpay
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sticky Order Summary Panel */}
        <div className="lg:col-span-4">
          <Card className="lg:sticky lg:top-24">
            <CardHeader>
              <CardTitle className="text-base">Payment Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <ul className="divide-y divide-border text-xs">
                {items.map((item) => (
                  <li key={item.productId} className="flex justify-between gap-2 py-2">
                    <span className="truncate text-foreground">
                      {item.name} × {item.quantity}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatINR((item.priceInr * item.quantity).toFixed(2))}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Total Quantity</span>
                <span className="tabular-nums">{itemCount}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-3 text-base font-bold">
                <span>Payable Total</span>
                <span className="tabular-nums text-[#0E5A36]">
                  {formatINR(subtotalInr.toFixed(2))}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Final amount is re-verified on the server before Razorpay order creation.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
