import type { Metadata } from "next";
import { InlineAlert } from "@/components/feedback/Feedback";
import { PublicLayout } from "@/components/layout/PublicLayout";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "Packntry terms and conditions for public website usage.",
};

export default function TermsPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold text-foreground">Terms &amp; Conditions</h1>
        <InlineAlert variant="warning" title="Draft Terms Notice">
          These terms are a development draft pending final legal and owner review prior to public
          production launch.
        </InlineAlert>
        <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <p>
            Submitting a business enquiry or distributor application through this website does not
            constitute a binding supply contract, credit approval, or distributor appointment.
          </p>
          <p>
            All commercial quotations, orders, and Mera Vyapar software subscriptions are governed
            by explicitly approved agreements.
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
