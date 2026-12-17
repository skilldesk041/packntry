import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { APP_IDENTITY } from "@/config/app";

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Suspense fallback={<div className="h-16 border-b border-border bg-surface" />}>
        <PublicHeader />
      </Suspense>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-1">
              <p className="font-heading text-base font-bold text-brand-primary">
                {APP_IDENTITY.name}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Disposable paper &amp; packaging manufacturing alongside Mera Vyapar business
                software.
              </p>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Company
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                <li>
                  <Link href="/about" className="hover:text-foreground">
                    About
                  </Link>
                </li>
                <li>
                  <Link href="/manufacturing" className="hover:text-foreground">
                    Manufacturing
                  </Link>
                </li>
                <li>
                  <Link href="/quality" className="hover:text-foreground">
                    Quality
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Products &amp; Business
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                <li>
                  <Link href="/products" className="hover:text-foreground">
                    Product Catalogue
                  </Link>
                </li>
                <li>
                  <Link href="/business" className="hover:text-foreground">
                    Wholesale &amp; B2B
                  </Link>
                </li>
                <li>
                  <Link href="/distributors" className="hover:text-foreground">
                    Distributor Opportunities
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Software
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                <li>
                  <Link href="/software" className="hover:text-foreground">
                    Software Products
                  </Link>
                </li>
                <li>
                  <Link href="/software/mera-vyapar" className="hover:text-foreground">
                    Mera Vyapar
                  </Link>
                </li>
                <li>
                  <Link href="/saas/login" className="hover:text-foreground">
                    SaaS Portal
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Resources
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                <li>
                  <Link href="/contact" className="hover:text-foreground">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-foreground">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-foreground">
                    Terms &amp; Conditions
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-border pt-6 text-xs text-muted-foreground">
            <span>{APP_IDENTITY.name} — Manufacturing, Commerce &amp; Business Software</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
