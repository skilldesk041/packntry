import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { CopyrightYear } from "@/components/layout/CopyrightYear";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { APP_IDENTITY } from "@/config/app";
import type { PublicCategorySummary } from "@/modules/commerce/public-catalogue";

export function PublicLayout({
  children,
  categories = [],
  contactSettings = null,
}: {
  children: ReactNode;
  categories?: PublicCategorySummary[];
  contactSettings?: Record<string, unknown> | null;
}) {
  const phone = typeof contactSettings?.phone === "string" ? contactSettings.phone.trim() : "";
  const email = typeof contactSettings?.email === "string" ? contactSettings.email.trim() : "";
  const address =
    typeof contactSettings?.address === "string" ? contactSettings.address.trim() : "";

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Suspense fallback={<div className="h-16 border-b border-border bg-surface" />}>
        <PublicHeader categories={categories} />
      </Suspense>
      <main className="flex-1">{children}</main>
      <footer className="bg-brand-deep text-white">
        <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:py-16">
          <div className="grid grid-cols-2 gap-8 sm:gap-10 lg:grid-cols-5">
            <div className="col-span-2 lg:col-span-1">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 font-heading text-lg font-bold"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] bg-white text-xs font-bold text-brand-deep">
                  P
                </span>
                <span>{APP_IDENTITY.name}</span>
              </Link>
              <p className="mt-3 text-xs leading-relaxed text-emerald-100/80">
                Disposable paper &amp; packaging manufacturing alongside Mera Vyapar business
                management software.
              </p>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                Quick Links
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-emerald-100/80">
                <li>
                  <Link href="/" className="transition-colors hover:text-white">
                    Home
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="transition-colors hover:text-white">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/products" className="transition-colors hover:text-white">
                    Products
                  </Link>
                </li>
                <li>
                  <Link href="/manufacturing" className="transition-colors hover:text-white">
                    Manufacturing
                  </Link>
                </li>
                <li>
                  <Link href="/business" className="transition-colors hover:text-white">
                    Wholesale
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="transition-colors hover:text-white">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                Product Categories
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-emerald-100/80">
                {categories.length > 0 ? (
                  categories.slice(0, 6).map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={`/products?category=${encodeURIComponent(cat.slug)}`}
                        className="transition-colors hover:text-white"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))
                ) : (
                  <li>
                    <Link href="/products" className="transition-colors hover:text-white">
                      View Product Catalogue
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                Business Solutions
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-emerald-100/80">
                <li>
                  <Link href="/business" className="transition-colors hover:text-white">
                    Business Enquiry
                  </Link>
                </li>
                <li>
                  <Link href="/distributors" className="transition-colors hover:text-white">
                    Distributor Application
                  </Link>
                </li>
                <li>
                  <Link href="/software/mera-vyapar" className="transition-colors hover:text-white">
                    Mera Vyapar
                  </Link>
                </li>
                <li>
                  <Link href="/quality" className="transition-colors hover:text-white">
                    Quality &amp; Standards
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                Get in Touch
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-emerald-100/80">
                {phone ? (
                  <li className="flex items-start gap-2">
                    <Phone
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                      aria-hidden="true"
                    />
                    <span>{phone}</span>
                  </li>
                ) : null}
                {email ? (
                  <li className="flex items-start gap-2">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                    <a href={`mailto:${email}`} className="hover:text-white">
                      {email}
                    </a>
                  </li>
                ) : null}
                {address ? (
                  <li className="flex items-start gap-2">
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                      aria-hidden="true"
                    />
                    <span>{address}</span>
                  </li>
                ) : null}
                {!phone && !email && !address && (
                  <li>
                    <Link
                      href="/contact"
                      className="inline-flex items-center gap-1.5 hover:text-white"
                    >
                      <Mail className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                      <span>Submit Contact Enquiry</span>
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-center gap-3 border-t border-emerald-800/70 pt-6 text-center text-xs text-emerald-200/80">
            <p>
              &copy;{" "}
              <Suspense fallback={<span>2026</span>}>
                <CopyrightYear />
              </Suspense>{" "}
              {APP_IDENTITY.name}. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <Link href="/privacy" className="transition-colors hover:text-white">
                Privacy Policy
              </Link>
              <Link href="/terms" className="transition-colors hover:text-white">
                Terms &amp; Conditions
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
