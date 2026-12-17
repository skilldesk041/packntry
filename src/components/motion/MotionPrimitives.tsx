"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { MOTION_DURATIONS, MOTION_EASING, type RevealVariant } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface RevealOnScrollProps {
  children: ReactNode;
  variant?: RevealVariant;
  delayMs?: number;
  className?: string;
}

const HIDDEN_TRANSFORM: Record<RevealVariant, string> = {
  "fade-in": "translate3d(0, 0, 0)",
  "fade-up": "translate3d(0, 16px, 0)",
  "slide-in": "translate3d(-16px, 0, 0)",
  "scale-in": "scale(0.98)",
};

export function RevealOnScroll({
  children,
  variant = "fade-up",
  delayMs = 0,
  className,
}: RevealOnScrollProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !("IntersectionObserver" in window)) {
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) {
      return;
    }

    el.style.opacity = "0";
    el.style.transform = HIDDEN_TRANSFORM[variant];
    el.style.transitionProperty = "opacity, transform";
    el.style.transitionDuration = `${MOTION_DURATIONS.revealMs}ms`;
    el.style.transitionTimingFunction = MOTION_EASING;
    el.style.transitionDelay = `${delayMs}ms`;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.style.opacity = "1";
            el.style.transform = "translate3d(0, 0, 0) scale(1)";
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -32px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [delayMs, variant]);

  return (
    <div ref={ref} className={cn(className)}>
      {children}
    </div>
  );
}

export function StaggerContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn(className)}>{children}</div>;
}
