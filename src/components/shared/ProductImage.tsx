"use client";

import { Package } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

export interface ProductImageProps {
  src?: string | null;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  iconClassName?: string;
}

/**
 * Centralized product image renderer supporting local static assets and external HTTPS URLs
 * without triggering Next.js remotePatterns 400 errors or hotlink-blocking 403s.
 * Gracefully falls back to a neutral icon state on missing or failed images.
 */
export function ProductImage({
  src,
  alt,
  sizes = "(max-width: 768px) 100vw, 400px",
  priority = false,
  className,
  iconClassName,
}: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const cleaned = typeof src === "string" ? src.trim() : "";
  const isExternal = /^https?:\/\//i.test(cleaned);
  const isValid = cleaned.length > 0 && (cleaned.startsWith("/") || isExternal);

  if (!isValid || failedSrc === cleaned) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F5F7F5] text-muted-foreground/60">
        <Package className={cn("h-10 w-10", iconClassName)} aria-hidden="true" />
      </div>
    );
  }

  return (
    <Image
      src={cleaned}
      alt={alt}
      fill
      priority={priority}
      unoptimized={isExternal}
      referrerPolicy="no-referrer"
      sizes={sizes}
      onError={() => setFailedSrc(cleaned)}
      className={cn("object-contain p-2", className)}
    />
  );
}
