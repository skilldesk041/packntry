import type { Metadata } from "next";
import {
  ArrowRight,
  Bell,
  ExternalLink,
  FileText,
  Headphones,
  Heart,
  MapPin,
  Package,
  ShoppingBag,
  ShoppingCart,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, StatCard } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PORTALS } from "@/config/portals";
import { formatINR } from "@/lib/utils";
import { getCustomerDashboardData } from "@/modules/commerce/customer-portal-service";
import { getMeraVyaparPromotionConfig } from "@/modules/commerce/mera-vyapar-promo.server";
import { getSession, getUserPortalAccess } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: PORTALS.customer.name,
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
        <div className="flex flex-wrap gap-2 shrink-0">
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

function orderBadgeStatus(status: string): "active" | "pending" | "failed" {
  if (status === "delivered" || status === "confirmed" || status === "captured") return "active";
  if (status === "cancelled" || status === "failed" || status === "rejected") return "failed";
  return "pending";
}

async function CustomerDashboardContent() {
  const session = await getSession();
  if (!session) {
    redirect("/customer/login");
  }
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer");
  }

  const [dash, access] = await Promise.all([
    getCustomerDashboardData(session.userId, session.email),
    getUserPortalAccess(session.userId).catch(() => null),
  ]);

  const greetingName = session.displayName?.trim() || session.email.split("@")[0] || "Customer";

  const quickActions = [
    {
      title: "Browse Products",
      description: "Explore published packaging products.",
      href: "/customer/products",
      icon: Package,
    },
    {
      title: "Shopping Cart",
      description: "Review your items and checkout.",
      href: "/customer/cart",
      icon: ShoppingCart,
    },
    {
      title: "Track Order",
      description: "Check live order status updates.",
      href: "/customer/track",
      icon: Truck,
    },
    {
      title: "Invoices",
      description: "View and download tax invoices.",
      href: "/customer/invoices",
      icon: FileText,
    },
    {
      title: "Saved Addresses",
      description: "Manage delivery addresses.",
      href: "/customer/addresses",
      icon: MapPin,
    },
    {
      title: "Contact Support",
      description: "Raise a ticket or track replies.",
      href: "/customer/support",
      icon: Headphones,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-border bg-surface p-5">
        <div className="space-y-1">
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            Welcome back, {greetingName}
          </h2>
          <p className="text-sm text-muted-foreground">
            Track orders, reorder packaging supplies, manage addresses, and request bulk quotes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {access?.hasFactoryAccess && (
            <Link href="/factory">
              <Button size="sm" variant="outline">
                Factory Portal
              </Button>
            </Link>
          )}
          {access?.isPlatformAdmin && (
            <Link href="/su">
              <Button size="sm" variant="outline">
                Admin Portal
              </Button>
            </Link>
          )}
          <Link href="/customer/notifications">
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Bell className="h-4 w-4" aria-hidden="true" />}
            >
              Notifications{dash.unreadNotifications > 0 ? ` (${dash.unreadNotifications})` : ""}
            </Button>
          </Link>
          <Link href="/customer/products">
            <Button size="sm" leftIcon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}>
              Continue Shopping
            </Button>
          </Link>
        </div>
      </div>

      {!dash.configured && (
        <InlineAlert variant="warning" title="Database Connection Unavailable">
          Unable to load your live account metrics right now. Please try again shortly.
        </InlineAlert>
      )}

      {/* Summary KPI Cards — 100% real database metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total Orders"
          value={dash.configured ? dash.totalOrders : null}
          unavailable={!dash.configured}
        />
        <StatCard
          label="Active Orders"
          value={dash.configured ? dash.activeOrders : null}
          unavailable={!dash.configured}
        />
        <StatCard
          label="Delivered Orders"
          value={dash.configured ? dash.deliveredOrders : null}
          unavailable={!dash.configured}
        />
        <StatCard
          label="Wishlist Items"
          value={dash.configured ? dash.wishlistCount : null}
          unavailable={!dash.configured}
        />
      </div>

      {/* Active / Recent Orders + Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>
              {dash.recentOrders.length > 0 ? "Recent Orders" : "Get Started with Packntry"}
            </CardTitle>
            {dash.recentOrders.length > 0 && (
              <Link
                href="/customer/orders"
                className="text-xs font-medium text-brand-primary hover:underline"
              >
                View All Orders →
              </Link>
            )}
          </CardHeader>
          <CardContent>
            {dash.recentOrders.length === 0 ? (
              <EmptyState
                title="No orders placed yet"
                description="Browse our published paper cups, plates, bowls, and packaging products to place your first order or request a bulk quote."
                action={
                  <Link href="/customer/products">
                    <Button
                      size="sm"
                      leftIcon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}
                    >
                      Start Shopping
                    </Button>
                  </Link>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-4">Order #</th>
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2 pr-4 text-right">Total</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {dash.recentOrders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="py-2.5 pr-4 font-mono text-xs font-medium text-foreground">
                          {ord.orderNumber}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-xs text-muted-foreground">
                          {ord.createdAt.toISOString().slice(0, 10)}
                        </td>
                        <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">
                          {formatINR(ord.totalAmount)}
                        </td>
                        <td className="py-2.5 pr-4">
                          <StatusBadge
                            status={orderBadgeStatus(ord.status)}
                            label={ord.status.replaceAll("_", " ")}
                          />
                        </td>
                        <td className="py-2.5 text-right">
                          <Link
                            href="/customer/track"
                            className="text-xs font-medium text-brand-primary hover:underline"
                          >
                            Track →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-2">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-border px-3 py-2.5 transition-colors hover:border-brand-primary/40 hover:bg-muted-surface"
                >
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand-light-green text-brand-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{action.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{action.description}</p>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Marketplace Products (Real Published Records) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Featured Marketplace Products ({dash.publishedProductsCount})</CardTitle>
          <Link
            href="/customer/products"
            className="text-xs font-medium text-brand-primary hover:underline"
          >
            Browse Full Catalogue →
          </Link>
        </CardHeader>
        <CardContent>
          {dash.recommendedProducts.length === 0 ? (
            <EmptyState
              title="No published products available yet"
              description="As soon as verified products are published to the Packntry marketplace, they will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {dash.recommendedProducts.map((p) => {
                const price = Number(p.publicPriceInr ?? 0);
                const hasPrice = Number.isFinite(price) && price > 0;
                return (
                  <Link
                    key={p.id}
                    href="/customer/products"
                    className="group flex flex-col overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface transition-colors hover:border-brand-primary/40"
                  >
                    <div className="flex h-32 items-center justify-center bg-muted-surface">
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                      ) : (
                        <Package className="h-8 w-8 text-muted-foreground/50" aria-hidden="true" />
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-primary">
                          {p.categoryName}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-sm font-semibold text-foreground">
                          {p.name}
                        </p>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold tabular-nums text-foreground">
                          {hasPrice ? formatINR(p.publicPriceInr) : "Request Quote"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-primary group-hover:underline">
                          <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                          View
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Compact Mera Vyapar Business Tools Card */}
      <Suspense fallback={null}>
        <CompactMeraVyaparCard />
      </Suspense>
    </div>
  );
}

export default function CustomerPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="py-8 text-sm text-muted-foreground">Loading customer dashboard...</div>
      }
    >
      <CustomerDashboardContent />
    </Suspense>
  );
}
