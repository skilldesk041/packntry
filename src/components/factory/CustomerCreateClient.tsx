"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input, Select, Textarea } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export function CustomerCreateClient() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [customerType, setCustomerType] = useState("retail_shopkeeper");
  const [segment, setSegment] = useState<"b2b" | "b2c">("b2b");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [gstStatus, setGstStatus] = useState("unregistered");
  const [gstin, setGstin] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("advance");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/factory/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          businessName: businessName || undefined,
          customerType,
          segment,
          mobile: mobile || undefined,
          email: email || undefined,
          gstStatus,
          gstin: gstin || undefined,
          paymentTerms,
          addressLine1: addressLine1 || undefined,
          city: city || undefined,
          state: state || undefined,
          pinCode: pinCode || undefined,
          notes: notes || undefined,
        }),
      });
      const data = (await res.json()) as {
        customer?: { id: string };
        error?: { message?: string };
      };
      if (!res.ok || !data.customer) {
        setError(data.error?.message || "Unable to create customer.");
        return;
      }
      router.push(`/factory/customers/${data.customer.id}`);
      router.refresh();
    } catch {
      setError("Network error while saving customer.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <InlineAlert variant="error">{error}</InlineAlert>}

      <Card>
        <CardHeader>
          <CardTitle>Basic &amp; Classification</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Customer Name" required>
            {(fp) => (
              <Input {...fp} required value={name} onChange={(e) => setName(e.target.value)} />
            )}
          </FormField>
          <FormField label="Business Name">
            {(fp) => (
              <Input
                {...fp}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
              />
            )}
          </FormField>
          <FormField label="Customer Type">
            {(fp) => (
              <Select
                {...fp}
                value={customerType}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomerType(val);
                  setSegment(val === "individual_retail" ? "b2c" : "b2b");
                }}
              >
                <option value="individual_retail">Individual Retail Customer</option>
                <option value="retail_shopkeeper">Retail Shopkeeper</option>
                <option value="wholesale_buyer">Wholesale Buyer</option>
                <option value="distributor">Distributor</option>
                <option value="restaurant_cafe">Restaurant or Cafe</option>
                <option value="caterer">Caterer</option>
                <option value="event_business">Event Business</option>
                <option value="corporate">Corporate Customer</option>
                <option value="institutional">Institutional Customer</option>
                <option value="other_business">Other Business Customer</option>
              </Select>
            )}
          </FormField>
          <FormField label="Default Payment Terms">
            {(fp) => (
              <Select
                {...fp}
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
              >
                <option value="advance">Advance Payment</option>
                <option value="on_delivery">Payment on Delivery</option>
                <option value="net_7">Net 7 Days</option>
                <option value="net_15">Net 15 Days</option>
                <option value="net_30">Net 30 Days</option>
              </Select>
            )}
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contact &amp; GST Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Mobile Number">
            {(fp) => <Input {...fp} value={mobile} onChange={(e) => setMobile(e.target.value)} />}
          </FormField>
          <FormField label="Email Address">
            {(fp) => (
              <Input
                {...fp}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            )}
          </FormField>
          {segment === "b2b" && (
            <>
              <FormField label="GST Registration Status">
                {(fp) => (
                  <Select {...fp} value={gstStatus} onChange={(e) => setGstStatus(e.target.value)}>
                    <option value="unregistered">Unregistered</option>
                    <option value="registered">Regular Registered</option>
                    <option value="composition">Composition</option>
                    <option value="exempt">Exempt</option>
                  </Select>
                )}
              </FormField>
              <FormField label="GSTIN (format validated only)">
                {(fp) => (
                  <Input
                    {...fp}
                    maxLength={15}
                    placeholder="15-char GSTIN"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  />
                )}
              </FormField>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Primary Address &amp; Notes</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField label="Address Line 1">
              {(fp) => (
                <Input
                  {...fp}
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                />
              )}
            </FormField>
          </div>
          <FormField label="City">
            {(fp) => <Input {...fp} value={city} onChange={(e) => setCity(e.target.value)} />}
          </FormField>
          <FormField label="State">
            {(fp) => <Input {...fp} value={state} onChange={(e) => setState(e.target.value)} />}
          </FormField>
          <FormField label="PIN Code">
            {(fp) => (
              <Input
                {...fp}
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
              />
            )}
          </FormField>
          <div className="sm:col-span-2">
            <FormField label="Internal Notes">
              {(fp) => (
                <Textarea
                  {...fp}
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              )}
            </FormField>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="submit" loading={submitting}>
          Create Customer
        </Button>
      </div>
    </form>
  );
}
