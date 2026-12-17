import type { Metadata } from "next";
import { InlineAlert } from "@/components/feedback/Feedback";
import { PublicLayout } from "@/components/layout/PublicLayout";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Packntry privacy policy and public enquiry data collection notice.",
};

export default function PrivacyPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold text-foreground">Privacy Policy</h1>
        <InlineAlert variant="warning" title="Draft Policy Notice">
          This policy is a development draft pending final legal and owner review prior to public
          production launch.
        </InlineAlert>
        <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <p>
            When you submit a contact, business, or distributor enquiry on Packntry, we collect only
            the contact and business details you provide in the form so our team can respond to your
            request.
          </p>
          <p>
            Authentication sessions use HttpOnly cookies managed by Better Auth. Packntry does not
            sell personal information or share manufacturing records with unrelated SaaS tenants.
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
