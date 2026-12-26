"use client";

import { CheckCircle2, MapPin, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export interface SavedAddressRecord {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string;
  district: string | null;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export function CustomerAddressesClient({
  initialAddresses,
}: {
  initialAddresses: SavedAddressRecord[];
}) {
  const [addresses, setAddresses] = useState<SavedAddressRecord[]>(initialAddresses);
  const [showForm, setShowForm] = useState(initialAddresses.length === 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [label, setLabel] = useState("Home");
  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [isDefault, setIsDefault] = useState(initialAddresses.length === 0);

  async function refreshAddresses() {
    const res = await fetch("/api/customer/addresses");
    const json = (await res.json().catch(() => ({}))) as { data?: SavedAddressRecord[] };
    if (Array.isArray(json.data)) setAddresses(json.data);
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/customer/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: label.trim() || "Home",
          recipientName: recipientName.trim(),
          phone: phone.trim(),
          addressLine1: addressLine1.trim(),
          addressLine2: addressLine2.trim() || null,
          landmark: landmark.trim() || null,
          city: city.trim(),
          district: district.trim() || null,
          state: state.trim(),
          pincode: pincode.trim(),
          isDefault,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) {
        throw new Error(json.error?.message || "Unable to save address.");
      }
      await refreshAddresses();
      setRecipientName("");
      setPhone("");
      setAddressLine1("");
      setAddressLine2("");
      setLandmark("");
      setCity("");
      setDistrict("");
      setState("");
      setPincode("");
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save address.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSetDefault(addressId: string) {
    setError(null);
    const res = await fetch("/api/customer/addresses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addressId }),
    });
    if (res.ok) await refreshAddresses();
  }

  async function handleDelete(addressId: string) {
    setError(null);
    const res = await fetch(`/api/customer/addresses?id=${encodeURIComponent(addressId)}`, {
      method: "DELETE",
    });
    if (res.ok) await refreshAddresses();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Manage your delivery addresses for faster checkout. Past order addresses are never
          changed.
        </p>
        <Button
          size="sm"
          variant={showForm ? "outline" : "primary"}
          onClick={() => setShowForm((v) => !v)}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          {showForm ? "Cancel" : "Add New Address"}
        </Button>
      </div>

      {error && <InlineAlert variant="error">{error}</InlineAlert>}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Add Delivery Address</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <FormField label="Label" required>
                  {(p) => (
                    <Input
                      {...p}
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="Home / Office"
                      required
                    />
                  )}
                </FormField>
                <FormField label="Recipient Name" required>
                  {(p) => (
                    <Input
                      {...p}
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      required
                    />
                  )}
                </FormField>
                <FormField label="Mobile Number" required>
                  {(p) => (
                    <Input
                      {...p}
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile"
                      required
                    />
                  )}
                </FormField>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Address Line 1" required>
                  {(p) => (
                    <Input
                      {...p}
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      placeholder="House/Flat, Building, Street"
                      required
                    />
                  )}
                </FormField>
                <FormField label="Address Line 2">
                  {(p) => (
                    <Input
                      {...p}
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                      placeholder="Area, Locality"
                    />
                  )}
                </FormField>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <FormField label="Landmark">
                  {(p) => (
                    <Input {...p} value={landmark} onChange={(e) => setLandmark(e.target.value)} />
                  )}
                </FormField>
                <FormField label="City" required>
                  {(p) => (
                    <Input {...p} value={city} onChange={(e) => setCity(e.target.value)} required />
                  )}
                </FormField>
                <FormField label="State" required>
                  {(p) => (
                    <Input
                      {...p}
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      required
                    />
                  )}
                </FormField>
                <FormField label="PIN Code" required>
                  {(p) => (
                    <Input
                      {...p}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      maxLength={6}
                      placeholder="6-digit PIN"
                      required
                    />
                  )}
                </FormField>
              </div>
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="h-4 w-4 accent-brand-primary"
                />
                <span>Set as default delivery address</span>
              </label>
              <Button type="submit" loading={busy}>
                Save Address
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {addresses.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              title="No Saved Addresses Yet"
              description="Add a delivery address to speed up your Packntry checkout."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {addresses.map((addr) => (
            <Card key={addr.id} className={addr.isDefault ? "border-brand-primary/60" : undefined}>
              <CardContent className="space-y-3 pt-5 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                    <span className="font-semibold text-foreground">{addr.label}</span>
                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-light-green px-2 py-0.5 text-[11px] font-semibold text-brand-primary">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Default
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(addr.id)}
                    aria-label={`Delete ${addr.label} address`}
                    className="rounded p-1 text-muted-foreground hover:bg-muted-surface hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="space-y-0.5 text-muted-foreground">
                  <p className="font-medium text-foreground">{addr.recipientName}</p>
                  <p>{addr.addressLine1}</p>
                  {addr.addressLine2 && <p>{addr.addressLine2}</p>}
                  {addr.landmark && <p>Landmark: {addr.landmark}</p>}
                  <p>
                    {addr.city}
                    {addr.district ? `, ${addr.district}` : ""}, {addr.state} — {addr.pincode}
                  </p>
                  <p className="pt-1 font-mono text-xs text-foreground">Phone: {addr.phone}</p>
                </div>
                {!addr.isDefault && (
                  <Button size="sm" variant="outline" onClick={() => handleSetDefault(addr.id)}>
                    Set as Default
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
