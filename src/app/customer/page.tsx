import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  CustomerOverviewClient,
  type SerializedDashboardData,
} from "@/components/customer/CustomerOverviewClient";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { PORTALS } from "@/config/portals";
import { getCustomerDashboardData } from "@/modules/commerce/customer-portal-service";
import { getMeraVyaparPromotionConfig } from "@/modules/commerce/mera-vyapar-promo.server";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: `Overview — ${PORTALS.customer.name}`,
  robots: { index: false, follow: false },
};

async function CompactMeraVyaparCard() {
  const promo = await getMeraVyaparPromotionConfig();
  if (!promo.isVisible || !promo.showOnCustomerDashboard) {
    return null;
  }

  return (
    <Card className="border-border bg-surface">
      <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
        <div className="min-w-0 max-w-2xl space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-primary">
            Business Tools · {promo.badgeText}
          </p>
          <p className="text-sm font-semibold text-foreground">{promo.headline}</p>
          <p className="text-xs text-muted-foreground">{promo.disclaimer}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <a href={promo.registerUrl} target="_blank" rel="noopener noreferrer">
            <Button
              size="sm"
              variant="outline"
              rightIcon={<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {promo.registerCtaLabel}
            </Button>
          </a>
          <a href={promo.accessUrl} target="_blank" rel="noopener noreferrer">
            <Button size="sm" variant="ghost">
              {promo.accessCtaLabel}
            </Button>
          </a>
        </div>
      </CardContent>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading dashboard">
      <div className="space-y-2">
        <div className="h-7 w-36 rounded-md bg-muted-surface" />
        <div className="h-4 w-64 rounded-md bg-muted-surface" />
      </div>
      <div className="h-36 rounded-2xl bg-brand-light-green/60" />
      <div className="h-20 rounded-2xl bg-muted-surface" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="h-20 rounded-xl bg-muted-surface" />
        <div className="h-20 rounded-xl bg-muted-surface" />
        <div className="h-20 rounded-xl bg-muted-surface" />
        <div className="h-20 rounded-xl bg-muted-surface" />
      </div>
      <div className="h-56 rounded-2xl bg-muted-surface" />
    </div>
  );
}

async function CustomerDashboardContent() {
  const session = await getSession();
  if (!session) {
    redirect("/customer/login");
  }
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer");
  }

  const dash = await getCustomerDashboardData(session.userId, session.email, { period: "30d" });
  const greetingName = session.displayName?.trim() || session.email.split("@")[0] || "Customer";

  const serialized: SerializedDashboardData = {
    ...dash,
    ordersRequiringAttention: dash.ordersRequiringAttention.map((i) => ({
      ...i,
      createdAt: i.createdAt.toISOString(),
    })),
    activeOrderList: dash.activeOrderList.map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
      latestEventAt: o.latestEventAt ? o.latestEventAt.toISOString() : null,
      events: o.events.map((e) => ({ ...e, createdAt: e.createdAt.toISOString() })),
    })),
    recentOrders: dash.recentOrders.map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
    })),
    buyAgainProducts: dash.buyAgainProducts.map((p) => ({
      ...p,
      lastOrderedAt: p.lastOrderedAt.toISOString(),
    })),
    recentEnquiries: dash.recentEnquiries.map((e) => ({
      ...e,
      createdAt: e.createdAt.toISOString(),
    })),
    recentNotifications: dash.recentNotifications.map((n) => ({
      ...n,
      createdAt: n.createdAt.toISOString(),
    })),
    recentPayments: dash.recentPayments.map((p) => ({
      ...p,
      createdAt: p.createdAt.toISOString(),
    })),
  };

  return (
    <CustomerOverviewClient
      initialData={serialized}
      greetingName={greetingName}
      promoSlot={
        <Suspense fallback={null}>
          <CompactMeraVyaparCard />
        </Suspense>
      }
    />
  );
}

export default function CustomerPortalPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <CustomerDashboardContent />
    </Suspense>
  );
}
