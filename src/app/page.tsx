import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import type { FaqItem } from "@/components/public/FAQAccordion";
import {
  DEFAULT_LANDING_FAQS,
  DistributorPartnershipSection,
  FaqSection,
  FinalCtaSection,
  HeroSection,
  ManufacturingShowcaseSection,
  MarketplaceCategoryRow,
  MarketplaceFeaturedProductsSection,
  MarketplaceHeroSection,
  MarketplaceServiceStrip,
  MeraVyaparShowcaseSection,
  PackagingSolutionsCarouselSection,
  ValuePropositionStrip,
  VerifiedTestimonialsSection,
  WhyChoosePackntrySection,
  type VerifiedTestimonial,
} from "@/components/public/LandingSections";
import { FloatingNavbar } from "@/components/ui/floating-navbar";
import { APP_IDENTITY } from "@/config/app";
import { getMeraVyaparPromotionConfig } from "@/modules/commerce/mera-vyapar-promo.server";
import {
  getPublicLandingData,
  getPublishedCategories,
  getPublishedSiteSettings,
} from "@/modules/commerce/public-catalogue";
import {
  getHomepageHeroVariant,
  getMobileFloatingDockEnabled,
} from "@/modules/platform/ui-settings.server";

const DEFAULT_HERO_BADGE = "PACKAGING MANUFACTURER & WHOLESALE SUPPLIER";
const DEFAULT_HERO_HEADING = "Premium Packaging Solutions for Every Business.";
const DEFAULT_HERO_SUBHEADING =
  "Packaging products and business solutions designed for retailers, distributors and growing businesses.";

function parseVerifiedTestimonials(raw: unknown): VerifiedTestimonial[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .filter(
      (item) =>
        typeof item.customerName === "string" &&
        item.customerName.trim().length > 0 &&
        typeof item.businessName === "string" &&
        item.businessName.trim().length > 0 &&
        typeof item.quote === "string" &&
        item.quote.trim().length > 0
    )
    .map((item, idx) => ({
      id: typeof item.id === "string" ? item.id : `testimonial-${idx}`,
      customerName: String(item.customerName).trim(),
      businessName: String(item.businessName).trim(),
      category: typeof item.category === "string" ? item.category.trim() : undefined,
      quote: String(item.quote).trim(),
      photoUrl: typeof item.photoUrl === "string" ? item.photoUrl.trim() : undefined,
    }));
}

function parseCmsFaqs(raw: unknown): FaqItem[] {
  if (!Array.isArray(raw)) return DEFAULT_LANDING_FAQS;
  const parsed = raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .filter(
      (item) =>
        typeof item.question === "string" &&
        item.question.trim().length > 0 &&
        typeof item.answer === "string" &&
        item.answer.trim().length > 0
    )
    .map((item, idx) => ({
      id: typeof item.id === "string" ? item.id : `faq-${idx}`,
      question: String(item.question).trim(),
      answer: String(item.answer).trim(),
    }));
  return parsed.length > 0 ? parsed : DEFAULT_LANDING_FAQS;
}

/**
 * Streams DB-backed marketplace collections & lower sections below the fold
 * so the header, 3-column hero, and service strip paint immediately for fast LCP.
 */
async function LandingDynamicSections() {
  const [{ categories, featuredProducts, landingSettings }, promo] = await Promise.all([
    getPublicLandingData(),
    getMeraVyaparPromotionConfig(),
  ]);

  const manufacturingVideoUrl =
    typeof landingSettings?.manufacturingVideoUrl === "string" &&
    landingSettings.manufacturingVideoUrl.trim().startsWith("http")
      ? landingSettings.manufacturingVideoUrl.trim()
      : null;

  const meraVyaparDemoUrl =
    typeof landingSettings?.meraVyaparDemoUrl === "string" &&
    landingSettings.meraVyaparDemoUrl.trim().startsWith("http")
      ? landingSettings.meraVyaparDemoUrl.trim()
      : null;

  const testimonials = parseVerifiedTestimonials(landingSettings?.testimonials);
  const faqs = parseCmsFaqs(landingSettings?.faqs);

  const promoSection = promo.isVisible ? (
    <MeraVyaparShowcaseSection promo={promo} demoUrl={meraVyaparDemoUrl} />
  ) : null;

  return (
    <>
      <MarketplaceCategoryRow categories={categories} />
      <MarketplaceFeaturedProductsSection products={featuredProducts} />
      {promo.placement === "after_hero" ? promoSection : null}
      <ManufacturingShowcaseSection videoUrl={manufacturingVideoUrl} />
      <DistributorPartnershipSection />
      {promo.placement === "after_distributor" ? promoSection : null}
      <WhyChoosePackntrySection />
      <VerifiedTestimonialsSection testimonials={testimonials} />
      <FaqSection faqs={faqs} />
      {promo.placement === "before_footer" ? promoSection : null}
      <FinalCtaSection />
    </>
  );
}

async function ConditionalDock() {
  const enabled = await getMobileFloatingDockEnabled();
  if (!enabled) return null;
  return <FloatingNavbar />;
}

async function HomePageShell() {
  const [categories, contactSettings, heroVariant] = await Promise.all([
    getPublishedCategories(),
    getPublishedSiteSettings("company_contact"),
    getHomepageHeroVariant(),
  ]);

  return (
    <PublicLayout categories={categories} contactSettings={contactSettings}>
      {heroVariant === "classic" ? (
        <>
          <HeroSection
            badge={DEFAULT_HERO_BADGE}
            heading={DEFAULT_HERO_HEADING}
            subheading={DEFAULT_HERO_SUBHEADING}
          />
          <ValuePropositionStrip />
          <PackagingSolutionsCarouselSection />
        </>
      ) : (
        <>
          <MarketplaceHeroSection categories={categories} />
          <MarketplaceServiceStrip />
        </>
      )}
      <Suspense
        fallback={
          <section
            aria-label="Loading marketplace sections"
            className="mx-auto max-w-[1440px] bg-[#F6F8F7] px-3 py-6 sm:px-6"
          >
            <div className="h-36 animate-pulse rounded-lg border border-[#E2E8E5] bg-white" />
          </section>
        }
      >
        <LandingDynamicSections />
      </Suspense>
      <Suspense fallback={null}>
        <ConditionalDock />
      </Suspense>
    </PublicLayout>
  );
}

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: APP_IDENTITY.name,
    description: APP_IDENTITY.description,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Suspense
        fallback={
          <PublicLayout>
            <section
              aria-label="Loading homepage"
              className="mx-auto max-w-[1440px] bg-[#F6F8F7] px-3 py-6 sm:px-6"
            >
              <div className="h-80 animate-pulse rounded-lg border border-[#E2E8E5] bg-white" />
            </section>
          </PublicLayout>
        }
      >
        <HomePageShell />
      </Suspense>
    </>
  );
}
