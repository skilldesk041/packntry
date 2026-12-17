"use client";

import { useRef, useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input, Textarea } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export function DistributorForm() {
  const [applicantName, setApplicantName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");
  const [existingBusinessType, setExistingBusinessType] = useState("");
  const [distributionExperience, setDistributionExperience] = useState("");
  const [intendedServiceArea, setIntendedServiceArea] = useState("");
  const [categoriesText, setCategoriesText] = useState("");
  const [additionalInfo, setAdditionalInfo] = useState("");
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
          : `dist-${Date.now()}`;

      const interestedCategories = categoriesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const response = await fetch("/api/public/distributor-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicantName,
          businessName,
          email,
          phone,
          city,
          district: district || undefined,
          state,
          existingBusinessType,
          distributionExperience: distributionExperience || undefined,
          intendedServiceArea,
          interestedCategories,
          additionalInfo: additionalInfo || undefined,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });

      const payload = (await response.json()) as {
        referenceNumber?: string;
        error?: { message?: string };
      };

      if (!response.ok || !payload.referenceNumber) {
        setError(payload.error?.message || "Unable to submit application. Please try again.");
        return;
      }

      setSubmittedRef(payload.referenceNumber);
    } catch {
      setError("Network error while submitting application. Your entries have been preserved.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Distributor Application</CardTitle>
        <p className="text-sm text-muted-foreground">
          Applications are recorded with pending-review status and evaluated through authorized
          Packntry administration workflows.
        </p>
      </CardHeader>
      <CardContent>
        {submittedRef ? (
          <InlineAlert variant="success" title="Application Submitted for Review">
            Your distributor application has been saved with reference number{" "}
            <span className="font-mono font-semibold">{submittedRef}</span> (Status: Pending
            Review).
          </InlineAlert>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <InlineAlert variant="error">{error}</InlineAlert>}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Applicant Name" required>
                {(props) => (
                  <Input
                    {...props}
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                  />
                )}
              </FormField>
              <FormField label="Business Name" required>
                {(props) => (
                  <Input
                    {...props}
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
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
              <FormField label="Phone Number" required>
                {(props) => (
                  <Input
                    {...props}
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                )}
              </FormField>
              <FormField label="City" required>
                {(props) => (
                  <Input
                    {...props}
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                )}
              </FormField>
              <FormField label="District">
                {(props) => (
                  <Input
                    {...props}
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                  />
                )}
              </FormField>
              <FormField label="State" required>
                {(props) => (
                  <Input
                    {...props}
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                  />
                )}
              </FormField>
              <FormField label="Existing Business Type" required>
                {(props) => (
                  <Input
                    {...props}
                    required
                    placeholder="Distributor, Wholesaler, Agency..."
                    value={existingBusinessType}
                    onChange={(e) => setExistingBusinessType(e.target.value)}
                  />
                )}
              </FormField>
              <FormField label="Intended Service Area" required>
                {(props) => (
                  <Input
                    {...props}
                    required
                    placeholder="City / District / Region"
                    value={intendedServiceArea}
                    onChange={(e) => setIntendedServiceArea(e.target.value)}
                  />
                )}
              </FormField>
              <FormField label="Distribution Experience (Optional)">
                {(props) => (
                  <Input
                    {...props}
                    value={distributionExperience}
                    onChange={(e) => setDistributionExperience(e.target.value)}
                  />
                )}
              </FormField>
            </div>

            <FormField
              label="Interested Product Categories"
              description="Comma-separated (e.g., Paper cups, Paper plates, Food containers)"
            >
              {(props) => (
                <Input
                  {...props}
                  value={categoriesText}
                  onChange={(e) => setCategoriesText(e.target.value)}
                />
              )}
            </FormField>

            <FormField label="Additional Information">
              {(props) => (
                <Textarea
                  {...props}
                  value={additionalInfo}
                  onChange={(e) => setAdditionalInfo(e.target.value)}
                />
              )}
            </FormField>

            <Button type="submit" loading={submitting}>
              Submit Distributor Application
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
