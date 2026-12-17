import { ArrowRight, Laptop } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Software Products",
  description:
    "Explore Packntry's independent business software division, starting with Mera Vyapar.",
};

export default function SoftwarePage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-[var(--public-max-width)] space-y-8 px-4 py-12 sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            Software Division
          </p>
          <h1 className="mt-2 text-3xl font-bold text-foreground">Packntry Software Products</h1>
          <p className="mt-3 max-w-3xl text-base text-muted-foreground">
            Packntry operates an independent software business focused on practical business
            management tools, beginning with Mera Vyapar.
          </p>
        </div>

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Laptop className="h-5 w-5 text-brand-accent" aria-hidden="true" />
              <span>Mera Vyapar — Business Billing &amp; ERP</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Independent business billing and ERP software designed for Indian businesses, covering
              billing, inventory management, customer records, expenses, reporting, and accounting
              workflows.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/software/mera-vyapar">
                <Button rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                  Explore Mera Vyapar
                </Button>
              </Link>
              <Link href="/saas/login">
                <Button variant="outline">SaaS Management Portal</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
