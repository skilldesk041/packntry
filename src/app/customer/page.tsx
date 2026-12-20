import type { Metadata } from "next";
import { Suspense } from "react";
import { ProtectedPortalShell } from "@/components/auth/ProtectedPortalShell";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { FloatingNavbar } from "@/components/ui/floating-navbar";
import { PORTALS } from "@/config/portals";
import { getMeraVyaparPromotionConfig } from "@/modules/commerce/mera-vyapar-promo.server";

export const metadata: Metadata = {
  title: PORTALS.customer.name,
  robots: { index: false, follow: false },
};

async function CustomerMeraVyaparCard() {
  const promo = await getMeraVyaparPromotionConfig();
  if (!promo.isVisible || !promo.showOnCustomerDashboard) {
    return null;
  }

  return (
    <Card className="border-primary/20 bg-surface">
      <CardHeader>
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-primary">
          {promo.badgeText}
        </p>
        <CardTitle className="text-lg">{promo.headline}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-muted-foreground">
        <p>{promo.description}</p>
        <div className="flex flex-wrap gap-3">
          <a href={promo.registerUrl} target="_blank" rel="noopener noreferrer">
            <Button size="sm">{promo.registerCtaLabel}</Button>
          </a>
          <a href={promo.accessUrl} target="_blank" rel="noopener noreferrer">
            <Button size="sm" variant="outline">
              {promo.accessCtaLabel}
            </Button>
          </a>
        </div>
        <p className="text-xs text-muted-foreground">{promo.disclaimer}</p>
      </CardContent>
    </Card>
  );
}

export default function CustomerPortalPage() {
  return (
    <ProtectedPortalShell
      portalName={PORTALS.customer.name}
      portalRoute="/customer"
      loginRoute="/customer/login"
    >
      <Suspense fallback={null}>
        <CustomerMeraVyaparCard />
      </Suspense>
      <Suspense fallback={null}>
        <FloatingNavbar />
      </Suspense>
    </ProtectedPortalShell>
  );
}
