"use client";

import { Save } from "lucide-react";
import { useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

interface ProfileProps {
  initial: {
    email: string;
    fullName: string;
    phone: string;
    businessName: string;
    gstin: string;
    emailNotifications: boolean;
    emailVerified: boolean;
    customerType: string;
  };
}

export function CustomerProfileClient({ initial }: ProfileProps) {
  const [fullName, setFullName] = useState(initial.fullName);
  const [phone, setPhone] = useState(initial.phone);
  const [businessName, setBusinessName] = useState(initial.businessName);
  const [gstin, setGstin] = useState(initial.gstin);
  const [emailNotifications, setEmailNotifications] = useState(initial.emailNotifications);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          businessName: businessName.trim(),
          gstin: gstin.trim().toUpperCase(),
          emailNotifications,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error?.message || "Failed to save profile.");
      }
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Personal &amp; Business Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <InlineAlert variant="error">{error}</InlineAlert>}
            {success && <InlineAlert variant="success">{success}</InlineAlert>}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Full Name" required>
                {(props) => (
                  <Input
                    {...props}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                )}
              </FormField>
              <FormField label="Mobile Number">
                {(props) => (
                  <Input
                    {...props}
                    type="tel"
                    placeholder="10-digit Indian mobile"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                )}
              </FormField>
              <FormField label="Business Name (Optional)">
                {(props) => (
                  <Input
                    {...props}
                    placeholder="For B2B / GST invoices"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                  />
                )}
              </FormField>
              <FormField label="GSTIN (Optional)">
                {(props) => (
                  <Input
                    {...props}
                    placeholder="15-character GSTIN"
                    maxLength={15}
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  />
                )}
              </FormField>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-foreground">
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-brand-primary"
              />
              <span>Receive order status and invoice notifications by email</span>
            </label>

            <div className="pt-2">
              <Button
                type="submit"
                loading={saving}
                leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
              >
                Save Changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Account Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Email Address</p>
            <p className="mt-0.5 break-all font-medium text-foreground">{initial.email}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              Email Verification
            </p>
            <p className="mt-0.5 font-medium text-emerald-700">
              {initial.emailVerified ? "Verified" : "Pending"}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Account Type</p>
            <p className="mt-0.5 font-medium capitalize text-foreground">{initial.customerType}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
