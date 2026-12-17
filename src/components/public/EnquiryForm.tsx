"use client";

import { useRef, useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input, Select, Textarea } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

interface EnquiryFormProps {
  defaultType: "general_contact" | "product_enquiry" | "business_enquiry" | "wholesale_enquiry";
  title: string;
  description: string;
  defaultProductSlug?: string;
  defaultEstimatedQuantity?: string;
  defaultQuantityUnit?: string;
  defaultSubject?: string;
  showBusinessFields?: boolean;
}

export function EnquiryForm({
  defaultType,
  title,
  description,
  defaultProductSlug,
  defaultEstimatedQuantity = "",
  defaultQuantityUnit = "",
  defaultSubject = "",
  showBusinessFields = false,
}: EnquiryFormProps) {
  const [enquiryType, setEnquiryType] = useState(defaultType);
  const [contactName, setContactName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [estimatedQuantity, setEstimatedQuantity] = useState(defaultEstimatedQuantity);
  const [quantityUnit, setQuantityUnit] = useState(defaultQuantityUnit);
  const [preferredContactMethod, setPreferredContactMethod] = useState("email");
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState("");
  const idempotencyKeyRef = useRef<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      idempotencyKeyRef.current ??=
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `enq-${Date.now()}`;

      const response = await fetch("/api/public/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryType,
          contactName,
          businessName: businessName || undefined,
          email,
          phone: phone || undefined,
          businessType: businessType || undefined,
          city: city || undefined,
          state: state || undefined,
          productSlug: defaultProductSlug || undefined,
          estimatedQuantity: estimatedQuantity || undefined,
          quantityUnit: quantityUnit || undefined,
          preferredContactMethod,
          subject: subject || undefined,
          message,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });

      const payload = (await response.json()) as {
        referenceNumber?: string;
        error?: { message?: string };
      };

      if (!response.ok || !payload.referenceNumber) {
        setError(payload.error?.message || "Unable to submit enquiry. Please try again.");
        return;
      }

      setSubmittedRef(payload.referenceNumber);
    } catch {
      setError("Network error while submitting enquiry. Your entries have been preserved.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <p className="text-sm text-muted-foreground">{description}</p>
      </CardHeader>
      <CardContent>
        {submittedRef ? (
          <div className="space-y-4">
            <InlineAlert variant="success" title="Enquiry Recorded">
              Your enquiry has been saved with reference number{" "}
              <span className="font-mono font-semibold">{submittedRef}</span>.
            </InlineAlert>
            <Button
              variant="outline"
              onClick={() => {
                setSubmittedRef(null);
                setMessage("");
                setSubject("");
                idempotencyKeyRef.current = null;
              }}
            >
              Submit Another Enquiry
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <InlineAlert variant="error">{error}</InlineAlert>}

            {defaultProductSlug && (
              <InlineAlert variant="info">
                Enquiry linked to product: <span className="font-mono">{defaultProductSlug}</span>
              </InlineAlert>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Contact Name" required>
                {(props) => (
                  <Input
                    {...props}
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                  />
                )}
              </FormField>

              <FormField label="Email Address" required>
                {(props) => (
                  <Input
                    {...props}
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                )}
              </FormField>

              <FormField label="Phone Number">
                {(props) => (
                  <Input
                    {...props}
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                )}
              </FormField>

              <FormField label="Preferred Contact Method">
                {(props) => (
                  <Select
                    {...props}
                    value={preferredContactMethod}
                    onChange={(e) => setPreferredContactMethod(e.target.value)}
                  >
                    <option value="email">Email</option>
                    <option value="phone">Phone</option>
                    <option value="whatsapp">WhatsApp</option>
                  </Select>
                )}
              </FormField>
            </div>

            {showBusinessFields && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Business Name">
                  {(props) => (
                    <Input
                      {...props}
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                    />
                  )}
                </FormField>
                <FormField label="Enquiry Type">
                  {(props) => (
                    <Select
                      {...props}
                      value={enquiryType}
                      onChange={(e) => setEnquiryType(e.target.value as typeof enquiryType)}
                    >
                      <option value="business_enquiry">Business Enquiry</option>
                      <option value="wholesale_enquiry">Wholesale / Bulk Enquiry</option>
                      <option value="product_enquiry">Product Enquiry</option>
                    </Select>
                  )}
                </FormField>
                <FormField label="Business Type">
                  {(props) => (
                    <Input
                      {...props}
                      placeholder="Retailer, Wholesaler, Cafe, Caterer..."
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value)}
                    />
                  )}
                </FormField>
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="City">
                    {(props) => (
                      <Input {...props} value={city} onChange={(e) => setCity(e.target.value)} />
                    )}
                  </FormField>
                  <FormField label="State">
                    {(props) => (
                      <Input {...props} value={state} onChange={(e) => setState(e.target.value)} />
                    )}
                  </FormField>
                </div>
                <FormField label="Estimated Quantity">
                  {(props) => (
                    <Input
                      {...props}
                      value={estimatedQuantity}
                      onChange={(e) => setEstimatedQuantity(e.target.value)}
                    />
                  )}
                </FormField>
                <FormField label="Quantity Unit">
                  {(props) => (
                    <Input
                      {...props}
                      placeholder="Cartons, Pieces, Packs..."
                      value={quantityUnit}
                      onChange={(e) => setQuantityUnit(e.target.value)}
                    />
                  )}
                </FormField>
              </div>
            )}

            {!showBusinessFields && (
              <FormField label="Subject">
                {(props) => (
                  <Input {...props} value={subject} onChange={(e) => setSubject(e.target.value)} />
                )}
              </FormField>
            )}

            <FormField label="Requirement / Message" required>
              {(props) => (
                <Textarea
                  {...props}
                  required
                  minLength={10}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              )}
            </FormField>

            <Button type="submit" loading={submitting}>
              Submit Enquiry
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
