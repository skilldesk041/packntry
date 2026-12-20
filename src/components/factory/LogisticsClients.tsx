"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  DELIVERY_FAILURE_REASONS,
  DELIVERY_PARTNER_TYPES,
  RATE_PRICING_METHODS,
  VEHICLE_TYPES,
} from "@/server/db/schema";

interface OptionItem {
  id: string;
  label: string;
}

export function ServiceAreaCreateForm({ warehouses }: { warehouses: OptionItem[] }) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [state, setState] = React.useState("Maharashtra");
  const [city, setCity] = React.useState("Pune");
  const [pinCode, setPinCode] = React.useState("");
  const [estimatedDays, setEstimatedDays] = React.useState("3");
  const [codAvailable, setCodAvailable] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/logistics/service-areas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseId: warehouseId || null,
          state,
          city,
          pinCode,
          estimatedDays: Number(estimatedDays),
          codAvailable,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to add service area.");
        return;
      }
      setPinCode("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-6"
    >
      <select
        value={warehouseId}
        onChange={(e) => setWarehouseId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        <option value="">All Warehouses</option>
        {warehouses.map((w) => (
          <option key={w.id} value={w.id}>
            {w.label}
          </option>
        ))}
      </select>
      <input
        required
        value={state}
        onChange={(e) => setState(e.target.value)}
        placeholder="State"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        required
        value={city}
        onChange={(e) => setCity(e.target.value)}
        placeholder="City"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        required
        value={pinCode}
        onChange={(e) => setPinCode(e.target.value)}
        placeholder="6-digit PIN"
        className="h-9 rounded-md border border-border bg-background px-3 font-mono text-sm"
      />
      <div className="flex items-center gap-2">
        <input
          value={estimatedDays}
          onChange={(e) => setEstimatedDays(e.target.value)}
          placeholder="Days"
          className="h-9 w-16 rounded-md border border-border bg-background px-2 text-sm"
        />
        <label className="flex items-center gap-1 text-xs">
          <input
            type="checkbox"
            checked={codAvailable}
            onChange={(e) => setCodAvailable(e.target.checked)}
          />
          COD
        </label>
      </div>
      <button
        disabled={busy}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Adding..." : "Add PIN Area"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-6">{error}</p>}
    </form>
  );
}

export function ShippingRateRuleCreateForm() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [pricingMethod, setPricingMethod] = React.useState<string>("weight");
  const [baseCharge, setBaseCharge] = React.useState("40");
  const [perKgRate, setPerKgRate] = React.useState("20");
  const [codHandlingFee, setCodHandlingFee] = React.useState("30");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/logistics/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          pricingMethod,
          baseCharge,
          perKgRate,
          codHandlingFee,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to create rate rule.");
        return;
      }
      setName("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-6"
    >
      <input
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Standard Weight Rate"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <select
        value={pricingMethod}
        onChange={(e) => setPricingMethod(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {RATE_PRICING_METHODS.map((m) => (
          <option key={m} value={m}>
            {m.replace(/_/g, " ")}
          </option>
        ))}
      </select>
      <input
        value={baseCharge}
        onChange={(e) => setBaseCharge(e.target.value)}
        placeholder="Base ₹"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        value={perKgRate}
        onChange={(e) => setPerKgRate(e.target.value)}
        placeholder="Per Kg ₹"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        value={codHandlingFee}
        onChange={(e) => setCodHandlingFee(e.target.value)}
        placeholder="COD Fee ₹"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <button
        disabled={busy}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Saving..." : "Add Rate Rule"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-6">{error}</p>}
    </form>
  );
}

export function DeliveryPartnerCreateForm() {
  const router = useRouter();
  const [partnerCode, setPartnerCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [contactPhone, setContactPhone] = React.useState("");
  const [partnerType, setPartnerType] = React.useState<string>("manufacturer_team");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/logistics/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ partnerCode, name, contactPhone, partnerType }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to add delivery partner.");
        return;
      }
      setPartnerCode("");
      setName("");
      setContactPhone("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-5"
    >
      <input
        required
        value={partnerCode}
        onChange={(e) => setPartnerCode(e.target.value.toUpperCase())}
        placeholder="DP-001"
        className="h-9 rounded-md border border-border bg-background px-3 font-mono text-sm"
      />
      <input
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Partner / Driver Name"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        required
        value={contactPhone}
        onChange={(e) => setContactPhone(e.target.value)}
        placeholder="Phone Number"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <select
        value={partnerType}
        onChange={(e) => setPartnerType(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {DELIVERY_PARTNER_TYPES.map((t) => (
          <option key={t} value={t}>
            {t.replace(/_/g, " ")}
          </option>
        ))}
      </select>
      <button
        disabled={busy}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Adding..." : "Add Partner"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-5">{error}</p>}
    </form>
  );
}

export function DeliveryVehicleCreateForm({ partners }: { partners: OptionItem[] }) {
  const router = useRouter();
  const [registrationRef, setRegistrationRef] = React.useState("");
  const [vehicleType, setVehicleType] = React.useState<string>("delivery_van");
  const [maxLoadKg, setMaxLoadKg] = React.useState("500");
  const [assignedDriverId, setAssignedDriverId] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/logistics/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registrationRef,
          vehicleType,
          maxLoadKg,
          assignedDriverId: assignedDriverId || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to add vehicle.");
        return;
      }
      setRegistrationRef("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-5"
    >
      <input
        required
        value={registrationRef}
        onChange={(e) => setRegistrationRef(e.target.value.toUpperCase())}
        placeholder="MH12AB1234"
        className="h-9 rounded-md border border-border bg-background px-3 font-mono text-sm"
      />
      <select
        value={vehicleType}
        onChange={(e) => setVehicleType(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {VEHICLE_TYPES.map((t) => (
          <option key={t} value={t}>
            {t.replace(/_/g, " ")}
          </option>
        ))}
      </select>
      <input
        required
        value={maxLoadKg}
        onChange={(e) => setMaxLoadKg(e.target.value)}
        placeholder="Max Load (kg)"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <select
        value={assignedDriverId}
        onChange={(e) => setAssignedDriverId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        <option value="">Unassigned Driver</option>
        {partners.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
      <button
        disabled={busy}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Adding..." : "Add Vehicle"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-5">{error}</p>}
    </form>
  );
}

export function ShipmentCreateForm({ fulfillments }: { fulfillments: OptionItem[] }) {
  const router = useRouter();
  const [fulfillmentOrderId, setFulfillmentOrderId] = React.useState(fulfillments[0]?.id ?? "");
  const [recipientName, setRecipientName] = React.useState("");
  const [recipientPhone, setRecipientPhone] = React.useState("");
  const [destinationAddress, setDestinationAddress] = React.useState("");
  const [destinationPinCode, setDestinationPinCode] = React.useState("");
  const [actualWeightKg, setActualWeightKg] = React.useState("5");
  const [idempotencyKey, setIdempotencyKey] = React.useState(
    () => `shp-${Math.random().toString(36).slice(2, 10)}`
  );
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/logistics/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fulfillmentOrderId,
          recipientName,
          recipientPhone,
          destinationAddress,
          destinationPinCode,
          actualWeightKg,
          idempotencyKey,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to create shipment.");
        return;
      }
      setIdempotencyKey(`shp-${Math.random().toString(36).slice(2, 10)}`);
      setRecipientName("");
      setRecipientPhone("");
      setDestinationAddress("");
      setDestinationPinCode("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-3"
    >
      <select
        required
        value={fulfillmentOrderId}
        onChange={(e) => setFulfillmentOrderId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {fulfillments.map((f) => (
          <option key={f.id} value={f.id}>
            {f.label}
          </option>
        ))}
      </select>
      <input
        required
        value={recipientName}
        onChange={(e) => setRecipientName(e.target.value)}
        placeholder="Recipient Name"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        required
        value={recipientPhone}
        onChange={(e) => setRecipientPhone(e.target.value)}
        placeholder="Recipient Phone"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        required
        value={destinationAddress}
        onChange={(e) => setDestinationAddress(e.target.value)}
        placeholder="Full Delivery Address"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm md:col-span-2"
      />
      <div className="flex gap-2">
        <input
          required
          value={destinationPinCode}
          onChange={(e) => setDestinationPinCode(e.target.value)}
          placeholder="6-digit PIN"
          className="h-9 w-28 rounded-md border border-border bg-background px-2 font-mono text-sm"
        />
        <input
          required
          value={actualWeightKg}
          onChange={(e) => setActualWeightKg(e.target.value)}
          placeholder="Kg"
          className="h-9 w-20 rounded-md border border-border bg-background px-2 text-sm"
        />
        <button
          disabled={busy || fulfillments.length === 0}
          type="submit"
          className="h-9 flex-1 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50"
        >
          {busy ? "Creating..." : "Create Shipment"}
        </button>
      </div>
      {error && <p className="text-xs text-red-600 md:col-span-3">{error}</p>}
    </form>
  );
}

export function ShipmentWorkflowPanel({
  shipmentId,
  paymentMethod,
  expectedCod,
  partners,
  vehicles,
}: {
  shipmentId: string;
  paymentMethod: string;
  expectedCod: string;
  partners: OptionItem[];
  vehicles: OptionItem[];
}) {
  const router = useRouter();
  const [partnerId, setPartnerId] = React.useState(partners[0]?.id ?? "");
  const [vehicleId, setVehicleId] = React.useState("");
  const [recipientName, setRecipientName] = React.useState("");
  const [otp, setOtp] = React.useState("");
  const [codCollectedAmount, setCodCollectedAmount] = React.useState(expectedCod);
  const [failureReason, setFailureReason] = React.useState<string>("customer_unavailable");
  const [rtoReason, setRtoReason] = React.useState("Undeliverable after attempts");
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  async function callApi(url: string, method: string, body: unknown, okText: string) {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErr(data.error || "Operation failed.");
        return;
      }
      setMsg(okText);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-4">
        <select
          value={partnerId}
          onChange={(e) => setPartnerId(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-2 text-xs"
        >
          {partners.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <select
          value={vehicleId}
          onChange={(e) => setVehicleId(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-2 text-xs"
        >
          <option value="">Optional Vehicle</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={busy || !partnerId}
          onClick={() =>
            void callApi(
              "/api/factory/logistics/assignments",
              "POST",
              { shipmentId, partnerId, vehicleId: vehicleId || null },
              "Assigned delivery partner."
            )
          }
          className="h-9 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50"
        >
          1. Assign Partner
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void callApi(
              "/api/factory/logistics/shipments",
              "PATCH",
              { shipmentId, toStatus: "picked_up", reason: "Pickup confirmed at warehouse" },
              "Pickup confirmed."
            )
          }
          className="h-9 rounded-md border border-border bg-background px-3 text-xs font-semibold disabled:opacity-50"
        >
          2. Confirm Pickup
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void callApi(
              "/api/factory/logistics/shipments",
              "PATCH",
              { shipmentId, toStatus: "out_for_delivery", reason: "Dispatched on delivery run" },
              "Out for delivery."
            )
          }
          className="h-9 rounded-md border border-border bg-background px-3 text-xs font-semibold disabled:opacity-50"
        >
          3. Out for Delivery
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void callApi(
              "/api/factory/logistics/otp",
              "POST",
              { shipmentId },
              "Delivery OTP generated."
            )
          }
          className="h-9 rounded-md border border-border bg-background px-3 text-xs font-semibold disabled:opacity-50"
        >
          Generate OTP
        </button>
      </div>

      <div className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-4">
        <input
          value={recipientName}
          onChange={(e) => setRecipientName(e.target.value)}
          placeholder="Recipient Name"
          className="h-10 rounded-md border border-border bg-background px-3 text-sm"
        />
        <input
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          placeholder="6-digit OTP (if OTP mode)"
          className="h-10 rounded-md border border-border bg-background px-3 font-mono text-sm"
        />
        {paymentMethod === "cod" && (
          <input
            value={codCollectedAmount}
            onChange={(e) => setCodCollectedAmount(e.target.value)}
            placeholder="COD Collected ₹"
            className="h-10 rounded-md border border-border bg-background px-3 text-sm"
          />
        )}
        <button
          type="button"
          disabled={busy || !recipientName}
          onClick={() =>
            void callApi(
              "/api/factory/logistics/deliver",
              "POST",
              {
                shipmentId,
                recipientName,
                otp: otp || null,
                verificationMethod: otp ? "otp" : "manual_ack",
                codCollectedAmount: paymentMethod === "cod" ? codCollectedAmount : null,
                idempotencyKey: `pod-${shipmentId}`,
              },
              "Delivery completed and POD recorded."
            )
          }
          className="h-10 rounded-md bg-emerald-700 px-4 text-xs font-semibold text-white disabled:opacity-50"
        >
          4. Complete Delivery &amp; POD
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-4">
        <select
          value={failureReason}
          onChange={(e) => setFailureReason(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-2 text-xs"
        >
          {DELIVERY_FAILURE_REASONS.map((r) => (
            <option key={r} value={r}>
              {r.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void callApi(
              "/api/factory/logistics/deliver",
              "PATCH",
              { shipmentId, failureReason },
              "Failed attempt logged."
            )
          }
          className="h-9 rounded-md border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-800 disabled:opacity-50"
        >
          Record Failed Attempt
        </button>

        <input
          value={rtoReason}
          onChange={(e) => setRtoReason(e.target.value)}
          placeholder="RTO Reason"
          className="h-9 flex-1 rounded-md border border-border bg-background px-3 text-sm"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void callApi(
              "/api/factory/logistics/rto",
              "POST",
              { shipmentId, rtoReason },
              "RTO initiated."
            )
          }
          className="h-9 rounded-md border border-red-300 bg-red-50 px-3 text-xs font-semibold text-red-700 disabled:opacity-50"
        >
          Initiate RTO
        </button>
      </div>

      {msg && <p className="text-xs font-medium text-emerald-700">{msg}</p>}
      {err && <p className="text-xs font-medium text-red-600">{err}</p>}
    </div>
  );
}

export function PublicTrackingLookupClient() {
  const [trackingNumber, setTrackingNumber] = React.useState("");
  const [token, setToken] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<{
    trackingNumber: string;
    orderReference: string;
    packageCount: number;
    status: string;
    estimatedDeliveryDate: string | null;
    timeline: Array<{ status: string; reason: string | null; eventTimestamp: string }>;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(
        `/api/public/tracking?trackingNumber=${encodeURIComponent(trackingNumber)}&token=${encodeURIComponent(token)}`
      );
      const data = (await res.json()) as {
        error?: string;
        tracking?: typeof result;
      };
      if (!res.ok || !data.tracking) {
        setError(data.error || "Unable to verify tracking details.");
        return;
      }
      setResult(data.tracking);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-3"
      >
        <input
          required
          value={trackingNumber}
          onChange={(e) => setTrackingNumber(e.target.value)}
          placeholder="Tracking Number (e.g. TRK-...)"
          className="h-10 rounded-md border border-border bg-background px-3 font-mono text-sm"
        />
        <input
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Verification Token"
          className="h-10 rounded-md border border-border bg-background px-3 font-mono text-sm"
        />
        <button
          disabled={busy}
          type="submit"
          className="h-10 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
        >
          {busy ? "Checking..." : "Track Shipment"}
        </button>
        {error && <p className="text-xs text-red-600 md:col-span-3">{error}</p>}
      </form>

      {result && (
        <div className="rounded-xl border border-border bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="font-mono text-xs text-muted-foreground">{result.trackingNumber}</p>
              <h2 className="text-lg font-bold text-foreground capitalize">
                {result.status.replace(/_/g, " ")}
              </h2>
            </div>
            <div className="text-right text-xs text-muted-foreground">
              <p>Order Ref: {result.orderReference}</p>
              <p>Packages: {result.packageCount}</p>
              {result.estimatedDeliveryDate && <p>ETA: {result.estimatedDeliveryDate}</p>}
            </div>
          </div>

          <ul className="mt-4 space-y-3 text-xs">
            {result.timeline.map((ev, idx) => (
              <li
                key={idx}
                className="flex items-start justify-between border-b border-border pb-2"
              >
                <div>
                  <p className="font-semibold capitalize text-foreground">
                    {ev.status.replace(/_/g, " ")}
                  </p>
                  {ev.reason && <p className="text-muted-foreground">{ev.reason}</p>}
                </div>
                <span className="font-mono text-muted-foreground">
                  {new Date(ev.eventTimestamp).toLocaleString("en-IN")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
