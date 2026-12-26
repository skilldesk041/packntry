"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import React, {
  useCallback,
  useEffect,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
} from "react";
import { cn } from "@/lib/utils";

export interface CarouselItem {
  id: string | number;
  stat: string;
  quote: string;
  author: string;
  role: string;
  defaultImage: string;
  selectedImage: string;
  alt?: string;
}

export interface CalendlyCarouselProps extends HTMLAttributes<HTMLDivElement> {
  items: CarouselItem[];
  autoPlayInterval?: number;
  pauseOnHover?: boolean;
}

/**
 * Lightweight, GPU-composited use-case carousel.
 * Eliminates the 60fps setState rAF loop and width/height layout thrashing
 * so transitions stay silky smooth on both mobile and desktop.
 */
export function CalendlyCarousel({
  items,
  autoPlayInterval = 5500,
  pauseOnHover = false,
  className,
  ...props
}: CalendlyCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const total = items.length;

  const goTo = useCallback(
    (index: number) => {
      if (total === 0) return;
      setActiveIndex(((index % total) + total) % total);
    },
    [total]
  );

  const handlePrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);
  const handleNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);

  useEffect(() => {
    if (total <= 1 || (pauseOnHover && isHovered)) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((curr) => (curr + 1) % total);
    }, autoPlayInterval);
    return () => window.clearTimeout(timer);
  }, [activeIndex, autoPlayInterval, isHovered, pauseOnHover, total]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      handlePrev();
    } else if (event.key === "ArrowRight") {
      handleNext();
    }
  };

  if (total === 0) return null;

  const getItem = (offset: number) => items[(((activeIndex + offset) % total) + total) % total]!;
  const current = getItem(0);
  const prev1 = getItem(-1);
  const next1 = getItem(1);
  const prev2 = getItem(-2);
  const next2 = getItem(2);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Packaging solutions showcase"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "relative mx-auto flex w-full max-w-[1240px] flex-col items-center py-4 outline-none select-none",
        className
      )}
      {...props}
    >
      <div
        id="carousel-view-panel"
        role="tabpanel"
        aria-live="polite"
        className="flex w-full items-center justify-center gap-3 md:gap-4"
      >
        {/* Outer left preview (desktop only) */}
        {total > 3 && (
          <button
            type="button"
            onClick={() => goTo(activeIndex - 2)}
            aria-label={`View ${prev2.stat}`}
            className="relative hidden h-[180px] w-[68px] shrink-0 overflow-hidden rounded-[22px] border border-border/80 bg-surface p-1.5 shadow-sm transition-transform duration-300 ease-out hover:scale-[1.03] xl:block"
          >
            <div className="relative size-full overflow-hidden rounded-[16px] bg-muted-surface">
              <Image
                src={prev2.defaultImage}
                alt={prev2.alt || prev2.author}
                fill
                sizes="68px"
                className="object-cover"
              />
            </div>
          </button>
        )}

        {/* Inner left preview (tablet & desktop) */}
        {total > 1 && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label={`Previous slide: ${prev1.stat}`}
            className="relative hidden h-[300px] w-[88px] shrink-0 overflow-hidden rounded-[26px] border border-border/80 bg-surface p-2 shadow-sm transition-transform duration-300 ease-out hover:scale-[1.02] md:block lg:h-[340px] lg:w-[104px]"
          >
            <div className="relative size-full overflow-hidden rounded-[18px] bg-muted-surface">
              <Image
                src={prev1.defaultImage}
                alt={prev1.alt || prev1.author}
                fill
                sizes="104px"
                className="object-cover"
              />
            </div>
          </button>
        )}

        {/* Active Center Card */}
        <article
          key={current.id}
          className="relative flex w-full max-w-[760px] flex-col overflow-hidden rounded-[24px] border border-border/80 bg-surface shadow-[0_10px_30px_rgba(15,23,42,0.08),0_4px_12px_rgba(15,23,42,0.05)] transition-opacity duration-300 ease-out sm:rounded-[28px] md:h-[420px] md:flex-row"
        >
          <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-7 md:p-8">
            <div>
              <h3 className="font-heading text-xl font-bold leading-tight tracking-tight text-foreground sm:text-2xl lg:text-3xl">
                {current.stat}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {current.quote}
              </p>
            </div>

            <div className="flex flex-col items-start gap-1.5 pt-2">
              <span className="inline-flex w-fit items-center rounded-md bg-brand-light-green px-2.5 py-1 text-xs font-semibold text-brand-primary">
                {current.author}
              </span>
              <span className="inline-flex w-fit max-w-full items-center rounded-md bg-muted-surface px-2.5 py-1 text-[11px] font-medium text-muted-foreground sm:text-xs">
                <span className="truncate">{current.role}</span>
              </span>
            </div>
          </div>

          <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-muted-surface md:aspect-auto md:h-full md:w-[44%]">
            <Image
              src={current.selectedImage}
              alt={current.alt || current.author}
              fill
              sizes="(max-width: 768px) 100vw, 340px"
              className="object-cover"
            />
          </div>

          {/* Mobile prev/next arrows */}
          {total > 1 && (
            <div className="absolute right-3 top-3 flex gap-1.5 md:hidden">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous slide"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-white/95 text-foreground shadow-sm"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next slide"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-white/95 text-foreground shadow-sm"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </article>

        {/* Inner right preview (tablet & desktop) */}
        {total > 1 && (
          <button
            type="button"
            onClick={handleNext}
            aria-label={`Next slide: ${next1.stat}`}
            className="relative hidden h-[300px] w-[88px] shrink-0 overflow-hidden rounded-[26px] border border-border/80 bg-surface p-2 shadow-sm transition-transform duration-300 ease-out hover:scale-[1.02] md:block lg:h-[340px] lg:w-[104px]"
          >
            <div className="relative size-full overflow-hidden rounded-[18px] bg-muted-surface">
              <Image
                src={next1.defaultImage}
                alt={next1.alt || next1.author}
                fill
                sizes="104px"
                className="object-cover"
              />
            </div>
          </button>
        )}

        {/* Outer right preview (desktop only) */}
        {total > 3 && (
          <button
            type="button"
            onClick={() => goTo(activeIndex + 2)}
            aria-label={`View ${next2.stat}`}
            className="relative hidden h-[180px] w-[68px] shrink-0 overflow-hidden rounded-[22px] border border-border/80 bg-surface p-1.5 shadow-sm transition-transform duration-300 ease-out hover:scale-[1.03] xl:block"
          >
            <div className="relative size-full overflow-hidden rounded-[16px] bg-muted-surface">
              <Image
                src={next2.defaultImage}
                alt={next2.alt || next2.author}
                fill
                sizes="68px"
                className="object-cover"
              />
            </div>
          </button>
        )}
      </div>

      {/* Pure CSS Progress Indicators (zero JS animation frames) */}
      <div role="tablist" aria-label="Use cases" className="mt-5 flex items-center gap-1.5">
        {items.map((item, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`carousel-tab-${idx}`}
              aria-controls="carousel-view-panel"
              aria-selected={isSelected}
              aria-label={`Use case ${idx + 1}: ${item.stat}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => goTo(idx)}
              className={cn(
                "h-2 cursor-pointer overflow-hidden rounded-full border-0 p-0 outline-none transition-[width] duration-300 ease-out focus-visible:ring-2 focus-visible:ring-brand-primary/40",
                isSelected
                  ? "w-16 bg-brand-light-green sm:w-20"
                  : "w-2 bg-brand-light-green hover:bg-brand-primary/40"
              )}
            >
              {isSelected && (
                <div
                  key={`${activeIndex}-${isHovered ? "paused" : "run"}`}
                  className="h-full origin-left rounded-full bg-brand-primary"
                  style={{
                    transform: isHovered ? "scaleX(1)" : undefined,
                    animation:
                      pauseOnHover && isHovered
                        ? "none"
                        : `carousel-progress ${autoPlayInterval}ms linear forwards`,
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      <style jsx>{`
        @keyframes carousel-progress {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }
      `}</style>
    </div>
  );
}
