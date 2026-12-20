import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { AnimatedTeamSection } from "@/components/public/AnimatedTeamSection";
import type { FaqItem } from "@/components/public/FAQAccordion";
import {
  AboutPackntrySection,
  CategoryShowcaseSection,
  DEFAULT_LANDING_FAQS,
  DistributorPartnershipSection,
  FaqSection,
  FeaturedProductsSection,
  FinalCtaSection,
  HeroSection,
  ManufacturingShowcaseSection,
  MeraVyaparShowcaseSection,
  PackagingSolutionsCarouselSection,
  ProcessTimelineSection,
  ValuePropositionStrip,
  VerifiedTestimonialsSection,
  WholesaleSolutionsSection,
  WhyChoosePackntrySection,
  type VerifiedTestimonial,
} from "@/components/public/LandingSections";
import { APP_IDENTITY } from "@/config/app";
import { getMeraVyaparPromotionConfig } from "@/modules/commerce/mera-vyapar-promo.server";
import { getPublicLandingData } from "@/modules/commerce/public-catalogue";

const ILLUSTRATIVE_TEAM_PORTRAITS = [
  {
    name: "Illustrative portrait one",
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=480&q=80",
  },
  {
    name: "Illustrative portrait two",
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=480&q=80",
  },
  {
    name: "Illustrative portrait three",
    image:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=480&q=80",
  },
  {
    name: "Illustrative portrait four",
    image:
      "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=480&q=80",
  },
  {
    name: "Illustrative portrait five",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=480&q=80",
  },
];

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

async function LandingPageContent() {
  const [{ categories, featuredProducts, homeCms, contactSettings, landingSettings }, promo] =
    await Promise.all([getPublicLandingData(), getMeraVyaparPromotionConfig()]);

  const heroSection = homeCms?.sections.find((s) => s.id === "hero");
  const aboutSection = homeCms?.sections.find((s) => s.id === "about");

  const heroBadge =
    typeof landingSettings?.heroBadge === "string" && landingSettings.heroBadge.trim()
      ? landingSettings.heroBadge.trim()
      : "PACKAGING MANUFACTURER & WHOLESALE SUPPLIER";

  const heroHeading = heroSection?.heading || "Premium Packaging Solutions for Every Business.";
  const heroSubheading =
    heroSection?.body ||
    "Packaging products and business solutions designed for retailers, distributors and growing businesses.";

  const aboutHeading = aboutSection?.heading || "Building Better Packaging for Growing Businesses.";
  const aboutBody =
    aboutSection?.body ||
    "Packntry operates an in-house disposable paper and packaging manufacturing business alongside wholesale supply, distributor partnerships, and its independent Mera Vyapar software division.";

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
    <PublicLayout categories={categories} contactSettings={contactSettings}>
      <HeroSection badge={heroBadge} heading={heroHeading} subheading={heroSubheading} />
      {promo.placement === "after_hero" ? promoSection : null}
      <ValuePropositionStrip />
      <PackagingSolutionsCarouselSection />
      <CategoryShowcaseSection categories={categories} />
      <FeaturedProductsSection products={featuredProducts} />
      <AboutPackntrySection heading={aboutHeading} body={aboutBody} />
      <ManufacturingShowcaseSection videoUrl={manufacturingVideoUrl} />
      <ProcessTimelineSection />
      <WholesaleSolutionsSection />
      <DistributorPartnershipSection />
      {promo.placement === "after_distributor" ? promoSection : null}
      <WhyChoosePackntrySection />
      <VerifiedTestimonialsSection testimonials={testimonials} />
      <AnimatedTeamSection
        title="People behind the work"
        description="Packaging and dependable service come together through people working carefully across every stage."
        members={ILLUSTRATIVE_TEAM_PORTRAITS}
      />
      <FaqSection faqs={faqs} />
      {promo.placement === "before_footer" ? promoSection : null}
      <FinalCtaSection />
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
            <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-20 sm:px-6">
              <div className="h-96 animate-pulse rounded-[var(--radius-xl)] bg-muted-surface" />
            </div>
          </PublicLayout>
        }
      >
        <LandingPageContent />
      </Suspense>
    </>
  );
}
