"use client";

import {
  ArrowRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  Factory,
  Package,
  Printer,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export interface HeroSlide {
  id: string;
  heading: string;
  highlight: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  imageSrc: string;
  imageAlt: string;
  badge?: string;
}

const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: "factory-direct",
    badge: "Factory Direct",
    heading: "Factory Direct",
    highlight: "Packaging Solutions",
    description:
      "Paper Plates, Cups, Bowls, Containers, Trays & more for Retail, Wholesale & Business.",
    ctaLabel: "Shop Now",
    ctaHref: "/products",
    imageSrc: "/images/landing/hero-packaging.jpg",
    imageAlt: "Disposable paper plates, cups, bowls and food packaging products",
  },
  {
    id: "manufacturing-quality",
    badge: "In-House Production",
    heading: "Consistent Quality",
    highlight: "Bulk Supply Ready",
    description:
      "Controlled manufacturing workflows and batch-checked packaging built for foodservice and trade.",
    ctaLabel: "Explore Manufacturing",
    ctaHref: "/manufacturing",
    imageSrc: "/images/landing/manufacturing-process.jpg",
    imageAlt: "Packntry disposable paper packaging manufacturing workflow",
  },
  {
    id: "mera-vyapar-tech",
    badge: "Business Tools",
    heading: "Run Billing Easily with",
    highlight: "Mera Vyapar Software",
    description:
      "Independent GST invoicing, stock tracking, and party ledger software for growing Indian businesses.",
    ctaLabel: "Explore Software",
    ctaHref: "/business-software",
    imageSrc: "/images/landing/mera-vyapar-showcase.jpg",
    imageAlt: "Mera Vyapar business billing and inventory software",
  },
];

export function MarketplaceHeroCarousel({ slides }: { slides?: HeroSlide[] }) {
  const activeSlides = slides && slides.length > 0 ? slides : DEFAULT_HERO_SLIDES;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = index % activeSlides.length;
  const slide = activeSlides[safeIndex] ?? DEFAULT_HERO_SLIDES[0];

  useEffect(() => {
    if (paused || activeSlides.length <= 1) return;
    if (typeof window !== "undefined") {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) return;
    }
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % activeSlides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, activeSlides.length]);

  function goPrev() {
    setIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  }

  function goNext() {
    setIndex((prev) => (prev + 1) % activeSlides.length);
  }

  return (
    <div
      className="relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-lg border border-[#E2E8E5] bg-[#E8F5EC] sm:min-h-[320px] lg:min-h-[360px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured promotions"
    >
      <Image
        src={slide.imageSrc}
        alt={slide.imageAlt}
        fill
        priority={safeIndex === 0}
        fetchPriority={safeIndex === 0 ? "high" : "auto"}
        sizes="(max-width: 1024px) 100vw, 64vw"
        className="object-cover object-right opacity-90"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#E8F5EC] via-[#E8F5EC]/92 to-[#E8F5EC]/20 sm:via-[#E8F5EC]/85"
      />

      {slide.badge ? (
        <div className="relative z-10 flex justify-end p-3 sm:p-4">
          <span className="inline-flex h-14 w-14 flex-col items-center justify-center rounded-full bg-[#075532] px-1 text-center text-[10px] font-bold leading-tight text-white shadow-sm sm:h-16 sm:w-16 sm:text-[11px]">
            {slide.badge}
          </span>
        </div>
      ) : (
        <div className="h-4" />
      )}

      <div className="relative z-10 mt-auto max-w-xl px-5 pb-8 pt-2 sm:px-8 sm:pb-10">
        <p className="text-sm font-semibold italic text-[#064529] sm:text-base">{slide.heading}</p>
        <h1 className="mt-1 font-heading text-2xl font-extrabold leading-tight tracking-tight text-[#101828] sm:text-4xl">
          {slide.highlight}
        </h1>
        <p className="mt-2.5 max-w-md text-xs leading-relaxed text-[#344054] sm:text-sm">
          {slide.description}
        </p>

        <div className="mt-4 hidden flex-wrap items-center gap-2 sm:flex">
          <span className="inline-flex items-center gap-1 rounded-md border border-[#075532]/20 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#064529]">
            <Factory className="h-3.5 w-3.5 text-[#075532]" aria-hidden="true" />
            Factory Supply
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-[#075532]/20 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#064529]">
            <Building2 className="h-3.5 w-3.5 text-[#075532]" aria-hidden="true" />
            Bulk Order
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-[#075532]/20 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#064529]">
            <Printer className="h-3.5 w-3.5 text-[#075532]" aria-hidden="true" />
            Custom Enquiry
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link
            href={slide.ctaHref}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#075532] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#086B3E]"
          >
            <span>{slide.ctaLabel}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {activeSlides.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="absolute left-2.5 top-1/2 z-10 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#E2E8E5] bg-white/90 text-[#101828] shadow-sm transition-colors hover:bg-white hover:text-[#075532]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="absolute right-2.5 top-1/2 z-10 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#E2E8E5] bg-white/90 text-[#101828] shadow-sm transition-colors hover:bg-white hover:text-[#075532]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <div
            className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5"
            role="tablist"
            aria-label="Hero slide indicators"
          >
            {activeSlides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                aria-label={`Slide ${idx + 1}: ${s.highlight}`}
                onClick={() => setIndex(idx)}
                className={cn(
                  "h-2 rounded-full transition-all",
                  idx === safeIndex
                    ? "w-5 bg-[#075532]"
                    : "w-2 bg-[#075532]/30 hover:bg-[#075532]/60"
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function MarketplaceHeroPromoStack() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-col lg:gap-3">
      <div className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-lg border border-[#E2E8E5] bg-[#F2F7F4] p-4">
        <div className="relative z-10">
          <div className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#E8F5EC] text-[#075532]">
            <Package className="h-4 w-4" aria-hidden="true" />
          </div>
          <h2 className="mt-2 text-base font-bold leading-snug text-[#101828]">Bulk Order?</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#475467]">
            Request wholesale &amp; carton-level pricing from Packntry.
          </p>
        </div>
        <Link
          href="/business"
          className="relative z-10 mt-3 inline-flex h-8 w-fit items-center gap-1.5 rounded-md bg-[#075532] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#086B3E]"
        >
          <span>Request Quotation</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-lg border border-[#E2E8E5] bg-[#E8F5EC] p-4">
        <div className="relative z-10">
          <div className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#075532]">
            <Printer className="h-4 w-4" aria-hidden="true" />
          </div>
          <h2 className="mt-2 text-base font-bold leading-snug text-[#101828]">
            Custom Printed Packaging
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#475467]">
            Enquire for branded cups, containers &amp; food boxes.
          </p>
        </div>
        <Link
          href="/contact"
          className="relative z-10 mt-3 inline-flex h-8 w-fit items-center gap-1.5 rounded-md bg-[#075532] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#086B3E]"
        >
          <span>Print Your Brand</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
