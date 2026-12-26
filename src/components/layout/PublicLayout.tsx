import {
  Briefcase,
  Building2,
  Compass,
  Factory,
  FileText,
  Home,
  Info,
  Laptop,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  ShieldCheck,
  Tags,
  Users,
} from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { CopyrightYear } from "@/components/layout/CopyrightYear";
import { GuestOnlyFooter } from "@/components/layout/GuestOnlyFooter";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { ScrollProgressBar } from "@/components/motion/MotionPrimitives";
import { FloatingNavbar } from "@/components/ui/floating-navbar";
import { APP_IDENTITY } from "@/config/app";
import type { PublicCategorySummary } from "@/modules/commerce/public-catalogue";

export function PublicLayout({
  children,
  categories = [],
  contactSettings = null,
  showMobileFloatingDock = false,
}: {
  children: ReactNode;
  categories?: PublicCategorySummary[];
  contactSettings?: Record<string, unknown> | null;
  showMobileFloatingDock?: boolean;
}) {
  const phone = typeof contactSettings?.phone === "string" ? contactSettings.phone.trim() : "";
  const email = typeof contactSettings?.email === "string" ? contactSettings.email.trim() : "";
  const address =
    typeof contactSettings?.address === "string" ? contactSettings.address.trim() : "";

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <ScrollProgressBar />
      <Suspense fallback={<div className="h-16 border-b border-border bg-surface" />}>
        <PublicHeader categories={categories} />
      </Suspense>
      <main className="flex-1">{children}</main>
      <GuestOnlyFooter>
        <footer className="bg-brand-deep text-white">
          <div className="mx-auto max-w-[var(--public-max-width)] px-4 pt-14 pb-24 sm:px-6 md:py-16">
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
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-200">
                  <Compass className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  <span>Quick Links</span>
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm text-emerald-100/80">
                  <li>
                    <Link
                      href="/"
                      className="inline-flex items-center gap-2 transition-colors hover:text-white"
                    >
                      <Home
                        className="h-3.5 w-3.5 shrink-0 text-emerald-300/80"
                        aria-hidden="true"
                      />
                      <span>Home</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/about"
                      className="inline-flex items-center gap-2 transition-colors hover:text-white"
                    >
                      <Info
                        className="h-3.5 w-3.5 shrink-0 text-emerald-300/80"
                        aria-hidden="true"
                      />
                      <span>About Us</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/products"
                      className="inline-flex items-center gap-2 transition-colors hover:text-white"
                    >
                      <Package
                        className="h-3.5 w-3.5 shrink-0 text-emerald-300/80"
                        aria-hidden="true"
                      />
                      <span>Products</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/manufacturing"
                      className="inline-flex items-center gap-2 transition-colors hover:text-white"
                    >
                      <Factory
                        className="h-3.5 w-3.5 shrink-0 text-emerald-300/80"
                        aria-hidden="true"
                      />
                      <span>Manufacturing</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/business"
                      className="inline-flex items-center gap-2 transition-colors hover:text-white"
                    >
                      <Building2
                        className="h-3.5 w-3.5 shrink-0 text-emerald-300/80"
                        aria-hidden="true"
                      />
                      <span>Wholesale</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/contact"
                      className="inline-flex items-center gap-2 transition-colors hover:text-white"
                    >
                      <MessageSquare
                        className="h-3.5 w-3.5 shrink-0 text-emerald-300/80"
                        aria-hidden="true"
                      />
                      <span>Contact</span>
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-200">
                  <Tags className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  <span>Product Categories</span>
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm text-emerald-100/80">
                  {categories.length > 0 ? (
                    categories.slice(0, 6).map((cat) => (
                      <li key={cat.id}>
                        <Link
                          href={`/products?category=${encodeURIComponent(cat.slug)}`}
                          className="inline-flex items-center gap-2 transition-colors hover:text-white"
                        >
                          <Package
                            className="h-3.5 w-3.5 shrink-0 text-emerald-300/80"
                            aria-hidden="true"
                          />
                          <span>{cat.name}</span>
                        </Link>
                      </li>
                    ))
                  ) : (
                    <li>
                      <Link
                        href="/products"
                        className="inline-flex items-center gap-2 transition-colors hover:text-white"
                      >
                        <Package
                          className="h-3.5 w-3.5 shrink-0 text-emerald-300/80"
                          aria-hidden="true"
                        />
                        <span>View Product Catalogue</span>
                      </Link>
                    </li>
                  )}
                </ul>
              </div>

              <div>
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-200">
                  <Briefcase className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  <span>Business Solutions</span>
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm text-emerald-100/80">
                  <li>
                    <Link
                      href="/business"
                      className="inline-flex items-center gap-2 transition-colors hover:text-white"
                    >
                      <Building2
                        className="h-3.5 w-3.5 shrink-0 text-emerald-300/80"
                        aria-hidden="true"
                      />
                      <span>Business Enquiry</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/distributors"
                      className="inline-flex items-center gap-2 transition-colors hover:text-white"
                    >
                      <Users
                        className="h-3.5 w-3.5 shrink-0 text-emerald-300/80"
                        aria-hidden="true"
                      />
                      <span>Distributor Application</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/software/mera-vyapar"
                      className="inline-flex items-center gap-2 transition-colors hover:text-white"
                    >
                      <Laptop
                        className="h-3.5 w-3.5 shrink-0 text-emerald-300/80"
                        aria-hidden="true"
                      />
                      <span>Mera Vyapar</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/quality"
                      className="inline-flex items-center gap-2 transition-colors hover:text-white"
                    >
                      <ShieldCheck
                        className="h-3.5 w-3.5 shrink-0 text-emerald-300/80"
                        aria-hidden="true"
                      />
                      <span>Quality &amp; Standards</span>
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-200">
                  <Mail className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  <span>Get in Touch</span>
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
                      <Mail
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                        aria-hidden="true"
                      />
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
                        className="inline-flex items-center gap-2 hover:text-white"
                      >
                        <Mail className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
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
                <Link
                  href="/download"
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                >
                  <span>Download App</span>
                </Link>
                <Link
                  href="/privacy"
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                >
                  <Lock className="h-3.5 w-3.5 text-emerald-300/80" aria-hidden="true" />
                  <span>Privacy Policy</span>
                </Link>
                <Link
                  href="/terms"
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                >
                  <FileText className="h-3.5 w-3.5 text-emerald-300/80" aria-hidden="true" />
                  <span>Terms &amp; Conditions</span>
                </Link>
              </div>
            </div>
          </div>
        </footer>
      </GuestOnlyFooter>
      {showMobileFloatingDock && (
        <Suspense fallback={null}>
          <FloatingNavbar />
        </Suspense>
      )}
    </div>
  );
}
