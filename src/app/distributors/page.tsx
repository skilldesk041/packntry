import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { DistributorForm } from "@/components/public/DistributorForm";

export const metadata: Metadata = {
  title: "Distributor Opportunities",
  description:
    "Apply to become a Packntry regional distribution partner for disposable paper and packaging products.",
};

export default function DistributorsPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-[var(--public-max-width)] space-y-8 px-4 py-12 sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
            Distribution
          </p>
          <h1 className="mt-2 text-3xl font-bold text-foreground">Distributor Opportunities</h1>
          <p className="mt-3 max-w-3xl text-base text-muted-foreground">
            Submit a distributor application to partner with Packntry. All applications enter a
            pending-review workflow and require formal administrative approval.
          </p>
        </div>

        <DistributorForm />
      </div>
    </PublicLayout>
  );
}
