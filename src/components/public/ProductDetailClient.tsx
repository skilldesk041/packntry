"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Heart,
  Layers,
  MapPin,
  Maximize2,
  MessageCircle,
  Minus,
  Package,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Store,
  Truck,
  X,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type TouchEvent } from "react";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { QuickLoginModal } from "@/components/auth/QuickLoginModal";
import { KeyValueList } from "@/components/data-display/DetailView";
import { EnquiryForm } from "@/components/public/EnquiryForm";
import { FormattedProductDescription } from "@/components/public/FormattedProductDescription";
import { getClientCustomerSession } from "@/lib/customer-session-client";
import {
  getClientWishlistIds,
  mutateWishlistItem,
  subscribeWishlistIds,
} from "@/lib/wishlist-client";
import { cn, formatINR } from "@/lib/utils";
import type {
  PublicProductDetail,
  PublicProductSummary,
} from "@/modules/commerce/public-catalogue";

type DetailTab = "description" | "specifications" | "packaging" | "seller" | "shipping";

const PIN_REGEX = /^[1-9]\d{5}$/;

export function ProductDetailClient({
  product,
  related,
  whatsappNumber,
}: {
  product: PublicProductDetail;
  related: PublicProductSummary[];
  whatsappNumber: string | null;
}) {
  const router = useRouter();
  const { addItem } = useCustomerCart();

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [galleryPaused, setGalleryPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const [imageErrorUrls, setImageErrorUrls] = useState<Set<string>>(() => new Set());
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<DetailTab>("description");
  const [mobileAccordion, setMobileAccordion] = useState<DetailTab | null>("description");
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [quickLoginOpen, setQuickLoginOpen] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistNotice, setWishlistNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getClientWishlistIds().then((ids) => {
      if (active) setWishlisted(ids.has(product.id));
    });
    const unsubscribe = subscribeWishlistIds((ids) => {
      if (active) setWishlisted(ids.has(product.id));
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [product.id]);

  // Delivery PIN code check state
  const [pincode, setPincode] = useState("");
  const [pinStatus, setPinStatus] = useState<{ type: "ok" | "error"; message: string } | null>(
    null
  );

  const images = product.images;
  const activeImage = images[selectedImageIdx] ?? null;
  const activeImageFailed = activeImage ? imageErrorUrls.has(activeImage.url) : false;

  const numericPrice = Number(product.publicPriceInr ?? 0);
  const hasOnlinePrice = Number.isFinite(numericPrice) && numericPrice > 0;
  const estimatedSubtotal = hasOnlinePrice ? numericPrice * quantity : 0;

  useEffect(() => {
    if (!lightboxOpen && !enquiryModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
        setEnquiryModalOpen(false);
      } else if (lightboxOpen && images.length > 1) {
        if (e.key === "ArrowRight") {
          setSelectedImageIdx((prev) => (prev + 1) % images.length);
        } else if (e.key === "ArrowLeft") {
          setSelectedImageIdx((prev) => (prev - 1 + images.length) % images.length);
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [enquiryModalOpen, images.length, lightboxOpen]);

  // Infinite auto-scroll gallery when product has multiple real images
  useEffect(() => {
    if (images.length <= 1 || galleryPaused || lightboxOpen) return;
    if (typeof window !== "undefined") {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) return;
    }
    const timer = window.setInterval(() => {
      setSelectedImageIdx((prev) => (prev + 1) % images.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [images.length, galleryPaused, lightboxOpen]);

  function handleGalleryPrev() {
    if (images.length <= 1) return;
    setSelectedImageIdx((prev) => (prev - 1 + images.length) % images.length);
  }

  function handleGalleryNext() {
    if (images.length <= 1) return;
    setSelectedImageIdx((prev) => (prev + 1) % images.length);
  }

  function handleGalleryTouchStart(e: TouchEvent<HTMLDivElement>) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setGalleryPaused(true);
  }

  function handleGalleryTouchEnd(e: TouchEvent<HTMLDivElement>) {
    const startX = touchStartX.current;
    touchStartX.current = null;
    const endX = e.changedTouches[0]?.clientX ?? null;
    if (startX !== null && endX !== null) {
      const deltaX = endX - startX;
      if (Math.abs(deltaX) > 40) {
        if (deltaX < 0) handleGalleryNext();
        else handleGalleryPrev();
      }
    }
    setGalleryPaused(false);
  }

  function markImageFailed(url: string) {
    setImageErrorUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  }

  function handleAddToCart() {
    if (!hasOnlinePrice) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: selectedVariant ? `${product.name} (${selectedVariant})` : product.name,
        priceInr: numericPrice,
        imageUrl: images[0]?.url ?? null,
      },
      quantity
    );
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 1800);
  }

  async function handleBuyNow() {
    if (!hasOnlinePrice) {
      setEnquiryModalOpen(true);
      return;
    }
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: selectedVariant ? `${product.name} (${selectedVariant})` : product.name,
        priceInr: numericPrice,
        imageUrl: images[0]?.url ?? null,
      },
      quantity
    );
    setBuyingNow(true);
    try {
      const state = await getClientCustomerSession({ force: true });
      if (state.authenticated) {
        router.push("/customer/checkout");
        return;
      }
      setQuickLoginOpen(true);
    } catch {
      setQuickLoginOpen(true);
    } finally {
      setBuyingNow(false);
    }
  }

  async function handleWishlistToggle() {
    setWishlistNotice(null);
    const result = await mutateWishlistItem(product.id, "toggle");
    if (result.status === "unauthenticated") {
      setQuickLoginOpen(true);
      return;
    }
    if (result.status === "forbidden" || result.status === "error") {
      setWishlistNotice(result.message);
      return;
    }
    setWishlisted(result.saved);
  }

  function handlePinCheck(e: FormEvent) {
    e.preventDefault();
    const cleaned = pincode.trim();
    if (!PIN_REGEX.test(cleaned)) {
      setPinStatus({ type: "error", message: "Enter a valid 6-digit Indian PIN code." });
      return;
    }
    setPinStatus({
      type: "ok",
      message: `PIN ${cleaned} recorded. Exact shipping charges & dispatch schedule are confirmed during checkout.`,
    });
  }

  function handleShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (!url || !navigator.clipboard) return;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    });
  }

  const cleanWhatsapp = whatsappNumber ? whatsappNumber.replace(/[^\d]/g, "") : "";
  const whatsappUrl =
    cleanWhatsapp.length >= 10
      ? `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
          `Hello Packntry, I am interested in ${product.name}${selectedVariant ? ` (${selectedVariant})` : ""} — Quantity: ${quantity}. Please share quotation details.`
        )}`
      : null;

  const quickSpecs = [
    ...(product.materialInfo ? [{ label: "Material", value: product.materialInfo }] : []),
    ...(product.packagingInfo ? [{ label: "Packaging", value: product.packagingInfo }] : []),
    ...product.specifications.slice(0, 2),
  ].slice(0, 4);

  const enquirySubject = `${product.name}${selectedVariant ? ` (${selectedVariant})` : ""}`;

  const tabs: Array<{ id: DetailTab; label: string; icon: typeof Layers }> = [
    { id: "description", label: "Description", icon: Layers },
    { id: "specifications", label: "Specifications", icon: ClipboardCheck },
    { id: "packaging", label: "Packaging & MOQ", icon: Package },
    { id: "seller", label: "Seller Information", icon: Store },
    { id: "shipping", label: "Shipping & Returns", icon: Truck },
  ];

  return (
    <div className="space-y-8 pb-24 lg:pb-0">
      {/* Main 3-Column Product Detail Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column (~36%): Product Gallery */}
        <div className="lg:col-span-4">
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto sm:flex-col sm:overflow-visible">
                {images.map((img, idx) => (
                  <button
                    key={`${img.url}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`View image ${idx + 1}`}
                    className={cn(
                      "relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border bg-surface transition-colors",
                      selectedImageIdx === idx
                        ? "border-brand-primary ring-2 ring-brand-primary/20"
                        : "border-border hover:border-brand-primary/60"
                    )}
                  >
                    <Image
                      src={img.url}
                      alt={img.alt || `${product.name} thumbnail ${idx + 1}`}
                      fill
                      unoptimized={/^https?:\/\//i.test(img.url)}
                      referrerPolicy="no-referrer"
                      sizes="64px"
                      onError={() => markImageFailed(img.url)}
                      className="object-contain p-1"
                    />
                  </button>
                ))}
              </div>
            )}

            <div
              className="relative flex-1 overflow-hidden rounded-xl border border-border bg-white"
              onMouseEnter={() => setGalleryPaused(true)}
              onMouseLeave={() => setGalleryPaused(false)}
              onTouchStart={handleGalleryTouchStart}
              onTouchEnd={handleGalleryTouchEnd}
            >
              <div className="relative aspect-square w-full bg-white select-none">
                {activeImage && !activeImageFailed ? (
                  <Image
                    key={activeImage.url}
                    src={activeImage.url}
                    alt={activeImage.alt || product.name}
                    fill
                    priority
                    unoptimized={/^https?:\/\//i.test(activeImage.url)}
                    referrerPolicy="no-referrer"
                    sizes="(max-width: 1024px) 100vw, 420px"
                    onError={() => markImageFailed(activeImage.url)}
                    className="object-contain p-3 transition-all duration-300 ease-out hover:scale-105 sm:p-4"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Package className="h-12 w-12 opacity-60" aria-hidden="true" />
                    <span className="text-xs">
                      {activeImage ? "Image unavailable" : "No image uploaded yet"}
                    </span>
                  </div>
                )}
              </div>

              {images.length > 1 && (
                <>
                  <span className="absolute right-3 top-3 rounded-full bg-slate-900/65 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    {selectedImageIdx + 1} / {images.length}
                  </span>
                  <button
                    type="button"
                    onClick={handleGalleryPrev}
                    aria-label="Previous product image"
                    className="absolute left-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-white/90 text-foreground shadow-sm transition-colors hover:bg-white hover:text-[#0E5A36]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleGalleryNext}
                    aria-label="Next product image"
                    className="absolute right-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-white/90 text-foreground shadow-sm transition-colors hover:bg-white hover:text-[#0E5A36]"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <div
                    className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 shadow-sm backdrop-blur-sm"
                    role="tablist"
                    aria-label="Product image indicators"
                  >
                    {images.map((img, idx) => (
                      <button
                        key={`${img.url}-dot-${idx}`}
                        type="button"
                        role="tab"
                        aria-selected={selectedImageIdx === idx}
                        aria-label={`Show image ${idx + 1}`}
                        onClick={() => setSelectedImageIdx(idx)}
                        className={cn(
                          "h-1.5 rounded-full transition-all",
                          selectedImageIdx === idx
                            ? "w-4 bg-[#0E5A36]"
                            : "w-1.5 bg-slate-400/70 hover:bg-slate-600"
                        )}
                      />
                    ))}
                  </div>
                </>
              )}

              {activeImage && !activeImageFailed && (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Open fullscreen image preview"
                  className="absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white/95 text-foreground shadow-sm transition-colors hover:bg-white"
                >
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Center Column (~38%): Product Information & Actions */}
        <div className="space-y-4 lg:col-span-5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/products?category=${encodeURIComponent(product.categorySlug)}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#0E5A36] ring-1 ring-emerald-200/80 hover:underline"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Packntry · {product.categoryName}</span>
            </Link>
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px] sm:leading-tight">
              {product.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {product.shortDescription}
            </p>
          </div>

          {/* Pricing Card */}
          <div className="rounded-xl border border-emerald-200/80 bg-[#F2FBF5] p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {hasOnlinePrice ? "Published Price" : "Wholesale Pricing"}
                </p>
                <p className="mt-0.5 text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
                  {hasOnlinePrice ? formatINR(numericPrice.toFixed(2)) : "Request a Quote"}
                </p>
              </div>
              {hasOnlinePrice && (
                <span className="inline-flex rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0E5A36] ring-1 ring-emerald-200">
                  Direct Factory Supply
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {hasOnlinePrice
                ? "Need bulk carton pricing? Use Request Bulk Quotation below for custom B2B rates."
                : "Submit your required quantity below to receive a formal factory quotation."}
            </p>
          </div>

          {/* Quick Spec Grid */}
          {quickSpecs.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {quickSpecs.map((spec) => (
                <div
                  key={spec.label}
                  className="rounded-lg border border-border bg-white px-3 py-2.5"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {spec.label}
                  </p>
                  <p className="mt-0.5 truncate text-xs font-bold text-foreground">{spec.value}</p>
                </div>
              ))}
            </div>
          )}

          {/* Variants */}
          {product.variants.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Select Variant / Size
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((variant) => (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => setSelectedVariant(variant)}
                    aria-pressed={selectedVariant === variant}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                      selectedVariant === variant
                        ? "border-[#0E5A36] bg-[#0E5A36] text-white"
                        : "border-border bg-white text-foreground hover:border-[#0E5A36]"
                    )}
                  >
                    {variant}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + Primary Purchase Actions (Flipkart-style clean layout) */}
          <div className="space-y-3 pt-1">
            {/* Row 1: Quantity stepper + Wishlist / Share */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Qty
                </span>
                <div className="inline-flex h-10 items-center rounded-lg border border-border bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="inline-flex h-full w-10 items-center justify-center text-foreground hover:bg-muted-surface"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(1000, q + 1))}
                    className="inline-flex h-full w-10 items-center justify-center text-foreground hover:bg-muted-surface"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleWishlistToggle}
                  aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-white text-muted-foreground transition-colors hover:border-rose-300 hover:text-rose-600"
                >
                  <Heart
                    className={cn("h-4 w-4", wishlisted && "fill-rose-600 text-rose-600")}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share product"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-white text-muted-foreground transition-colors hover:border-[#0E5A36] hover:text-[#0E5A36]"
                >
                  {copiedLink ? (
                    <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {wishlistNotice && (
              <p className="text-xs text-muted-foreground">
                {wishlistNotice}{" "}
                <Link href="/customer/login" className="font-semibold text-[#0E5A36] underline">
                  Customer Login
                </Link>
              </p>
            )}

            {/* Row 2: Equal-width crisp Add to Cart + Buy Now buttons (no line wrapping) */}
            <div className={cn("grid gap-2.5", hasOnlinePrice ? "grid-cols-2" : "grid-cols-1")}>
              {hasOnlinePrice && (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border-2 border-[#0E5A36] bg-white px-3 text-sm font-bold text-[#0E5A36] transition-colors hover:bg-emerald-50"
                >
                  {addedToCart ? (
                    <>
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Added</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Add to Cart</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                disabled={buyingNow}
                onClick={handleBuyNow}
                className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#0E5A36] px-3 text-sm font-bold text-white transition-colors hover:bg-[#0B472B] disabled:opacity-70"
              >
                <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {buyingNow ? "Checking..." : hasOnlinePrice ? "Buy Now" : "Request Quote"}
                </span>
              </button>
            </div>

            {/* Row 3: Bulk Quotation + optional WhatsApp */}
            <button
              type="button"
              onClick={() => setEnquiryModalOpen(true)}
              className="inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-emerald-700/35 bg-[#F7FBF8] px-4 text-sm font-semibold text-[#0E5A36] transition-colors hover:bg-emerald-50"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Request Bulk Quotation</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-[#0E5A36] transition-colors hover:bg-emerald-50"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>WhatsApp Enquiry</span>
              </a>
            )}
          </div>
        </div>

        {/* Right Column (~26%): Sticky Purchase Panel */}
        <div className="space-y-4 lg:col-span-3">
          <div className="space-y-4 lg:sticky lg:top-24">
            {/* Delivery PIN Check */}
            <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <MapPin className="h-4 w-4 text-[#0E5A36]" aria-hidden="true" />
                <span>Delivery Check</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Enter your 6-digit PIN code to verify delivery availability.
              </p>
              <form onSubmit={handlePinCheck} className="mt-3 flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit PIN"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-[#F8FAF8] px-3 text-xs text-foreground focus:border-[#0E5A36] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-9 shrink-0 rounded-lg bg-[#0E5A36] px-3.5 text-xs font-semibold text-white hover:bg-[#0B472B]"
                >
                  Check
                </button>
              </form>
              {pinStatus && (
                <p
                  className={cn(
                    "mt-2 text-[11px] leading-relaxed",
                    pinStatus.type === "ok" ? "text-emerald-700" : "text-rose-600"
                  )}
                >
                  {pinStatus.message}
                </p>
              )}
            </div>

            {/* Order Summary */}
            <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <ShoppingCart className="h-4 w-4 text-[#0E5A36]" aria-hidden="true" />
                <span>Order Summary</span>
              </div>
              <div className="mt-3 space-y-2 border-b border-border pb-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Unit Price</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {hasOnlinePrice ? formatINR(numericPrice.toFixed(2)) : "On Quote"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quantity</span>
                  <span className="font-semibold tabular-nums text-foreground">{quantity}</span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-sm font-bold">
                <span>Estimated Total</span>
                <span className="tabular-nums text-[#0E5A36]">
                  {hasOnlinePrice ? formatINR(estimatedSubtotal.toFixed(2)) : "On Quote"}
                </span>
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Taxes &amp; shipping are calculated and verified on the server at checkout.
              </p>

              <button
                type="button"
                onClick={hasOnlinePrice ? handleAddToCart : () => setEnquiryModalOpen(true)}
                className="mt-3 hidden h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0E5A36] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0B472B] lg:inline-flex"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                <span>
                  {hasOnlinePrice
                    ? addedToCart
                      ? "Added to Cart"
                      : "Add to Cart"
                    : "Request Quotation"}
                </span>
              </button>
            </div>

            {/* Seller Information Card */}
            <button
              type="button"
              onClick={() => setActiveTab("seller")}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-white p-4 text-left shadow-sm transition-colors hover:border-[#0E5A36]/50"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#0E5A36]">
                  <Store className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Sold by
                  </p>
                  <p className="truncate text-xs font-bold text-foreground">Packntry Factory</p>
                  <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Direct Manufacturer
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Information Tabs */}
      <section className="hidden rounded-xl border border-border bg-white shadow-sm lg:block">
        <div
          role="tablist"
          aria-label="Product information"
          className="flex flex-wrap border-b border-border px-4"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-2 border-b-2 px-4 py-3.5 text-sm font-semibold transition-colors",
                  active
                    ? "border-[#0E5A36] text-[#0E5A36]"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {activeTab === "description" && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="min-w-0 space-y-3 lg:col-span-7">
                <h2 className="text-base font-bold text-foreground">Product Description</h2>
                <FormattedProductDescription text={product.description} />
              </div>
              <div className="min-w-0 lg:col-span-5">
                <h2 className="mb-3 text-base font-bold text-foreground">Quick Specifications</h2>
                {product.specifications.length > 0 || product.materialInfo ? (
                  <div className="overflow-hidden rounded-lg border border-border bg-white">
                    <dl className="divide-y divide-border">
                      {[
                        ...(product.materialInfo
                          ? [{ label: "Material", value: product.materialInfo }]
                          : []),
                        ...product.specifications,
                      ].map((spec) => (
                        <div
                          key={spec.label}
                          className="grid grid-cols-5 gap-3 px-4 py-2.5 text-sm"
                        >
                          <dt className="col-span-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            {spec.label}
                          </dt>
                          <dd className="col-span-3 min-w-0 break-words font-medium text-foreground [overflow-wrap:anywhere]">
                            {spec.value || "—"}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Detailed specifications are confirmed on enquiry.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === "specifications" && (
            <div>
              <h2 className="mb-4 text-base font-bold text-foreground">Published Specifications</h2>
              {product.specifications.length > 0 || product.materialInfo ? (
                <KeyValueList
                  items={[
                    ...(product.materialInfo
                      ? [{ label: "Material", value: product.materialInfo }]
                      : []),
                    ...product.specifications,
                  ]}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Detailed specifications are available on enquiry.
                </p>
              )}
            </div>
          )}

          {activeTab === "packaging" && (
            <div className="space-y-3 text-sm">
              <h2 className="text-base font-bold text-foreground">Packaging &amp; MOQ</h2>
              <p className="text-muted-foreground">
                {product.packagingInfo ||
                  "Packaging configuration and minimum order quantities are confirmed during quotation."}
              </p>
              {product.variants.length > 0 && (
                <p className="text-foreground">
                  <span className="font-semibold">Available Variants: </span>
                  {product.variants.join(", ")}
                </p>
              )}
            </div>
          )}

          {activeTab === "seller" && (
            <div className="space-y-3 text-sm">
              <h2 className="text-base font-bold text-foreground">Packntry Factory</h2>
              <p className="text-muted-foreground">
                This product is listed directly from the Packntry authorized manufacturing
                catalogue. All orders are processed securely through Packntry Checkout.
              </p>
              <Link
                href={`/products?category=${encodeURIComponent(product.categorySlug)}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E5A36] hover:underline"
              >
                Browse more {product.categoryName} →
              </Link>
            </div>
          )}

          {activeTab === "shipping" && (
            <div className="space-y-3 text-sm text-muted-foreground">
              <h2 className="text-base font-bold text-foreground">Shipping &amp; Returns</h2>
              <p>
                Review our official shipping schedules and return eligibility guidelines before
                placing an order.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/shipping-policy"
                  className="text-xs font-semibold text-[#0E5A36] underline"
                >
                  Shipping Policy
                </Link>
                <Link
                  href="/return-policy"
                  className="text-xs font-semibold text-[#0E5A36] underline"
                >
                  Return Policy
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Mobile Accordions */}
      <section className="divide-y divide-border rounded-xl border border-border bg-white lg:hidden">
        {(
          [
            { id: "description" as const, title: "Description", body: product.description },
            {
              id: "specifications" as const,
              title: "Specifications",
              body:
                product.specifications.length > 0
                  ? product.specifications.map((s) => `${s.label}: ${s.value}`).join(" • ")
                  : product.materialInfo || "Specifications available on enquiry.",
            },
            {
              id: "packaging" as const,
              title: "Packaging & MOQ",
              body:
                product.packagingInfo ||
                (product.variants.length > 0
                  ? `Variants: ${product.variants.join(", ")}`
                  : "Packaging details confirmed on quotation."),
            },
            {
              id: "seller" as const,
              title: "Seller Information",
              body: "Packntry Factory — Direct manufacturer supply processed securely via Packntry.",
            },
            {
              id: "shipping" as const,
              title: "Shipping & Returns",
              body: "Exact shipping charges and return eligibility follow Packntry Shipping & Return policies.",
            },
          ] as const
        ).map((sec) => {
          const isOpen = mobileAccordion === sec.id;
          return (
            <div key={sec.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setMobileAccordion(isOpen ? null : sec.id)}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold text-foreground"
              >
                <span>{sec.title}</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-muted-foreground transition-transform duration-200",
                    isOpen && "rotate-180 text-[#0E5A36]"
                  )}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="px-4 pb-4 text-sm leading-relaxed text-muted-foreground">
                  {sec.id === "description" ? (
                    <FormattedProductDescription text={sec.body} />
                  ) : (
                    sec.body
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-4 border-t border-border pt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-foreground">Related Products</h2>
            <Link
              href={`/products?category=${encodeURIComponent(product.categorySlug)}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E5A36] hover:underline"
            >
              <span>View all {product.categoryName}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {related.map((item) => {
              const firstImg = item.images[0];
              return (
                <Link
                  key={item.id}
                  href={`/products/${encodeURIComponent(item.slug)}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-white transition-colors hover:border-[#0E5A36]/50"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-white sm:aspect-[4/3]">
                    {firstImg ? (
                      <Image
                        src={firstImg.url}
                        alt={firstImg.alt || item.name}
                        fill
                        unoptimized={/^https?:\/\//i.test(firstImg.url)}
                        referrerPolicy="no-referrer"
                        sizes="(max-width: 640px) 50vw, 240px"
                        className="object-contain p-2 transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted-foreground">
                        <Package className="h-8 w-8 opacity-60" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                    <h3 className="line-clamp-2 text-xs font-semibold text-foreground">
                      {item.name}
                    </h3>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold tabular-nums text-foreground">
                        {item.publicPriceInr ? formatINR(item.publicPriceInr) : "On Quote"}
                      </span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-[#0E5A36]">
                        <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Action Bar (Flipkart-style 50/50 with icons) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] lg:hidden">
        <div className={cn("grid gap-2.5", hasOnlinePrice ? "grid-cols-2" : "grid-cols-1")}>
          {hasOnlinePrice && (
            <button
              type="button"
              onClick={handleAddToCart}
              className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border-2 border-[#0E5A36] bg-white px-3 text-sm font-bold text-[#0E5A36] transition-colors active:bg-emerald-50"
            >
              {addedToCart ? (
                <>
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Add to Cart</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            disabled={buyingNow}
            onClick={handleBuyNow}
            className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#0E5A36] px-3 text-sm font-bold text-white transition-colors active:bg-[#0B472B] disabled:opacity-70"
          >
            <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{buyingNow ? "Please wait..." : hasOnlinePrice ? "Buy Now" : "Get Quote"}</span>
          </button>
        </div>
      </div>

      {/* Fullscreen Image Lightbox */}
      {lightboxOpen && activeImage && !activeImageFailed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Product image preview"
        >
          <button
            type="button"
            aria-label="Close image preview"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={() =>
                  setSelectedImageIdx((prev) => (prev - 1 + images.length) % images.length)
                }
                className="absolute left-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <ArrowLeft className="h-6 w-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={() => setSelectedImageIdx((prev) => (prev + 1) % images.length)}
                className="absolute right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <ArrowRight className="h-6 w-6" aria-hidden="true" />
              </button>
            </>
          )}

          <div className="relative h-[75vh] w-full max-w-4xl">
            <Image
              src={activeImage.url}
              alt={activeImage.alt || product.name}
              fill
              unoptimized={/^https?:\/\//i.test(activeImage.url)}
              referrerPolicy="no-referrer"
              sizes="100vw"
              className="object-contain"
            />
          </div>
        </div>
      )}

      {/* Bulk Quotation Modal */}
      {enquiryModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Product bulk quotation form"
        >
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-surface shadow-xl">
            <button
              type="button"
              aria-label="Close quotation modal"
              onClick={() => setEnquiryModalOpen(false)}
              className="absolute right-4 top-4 z-10 rounded-md p-1.5 text-muted-foreground hover:bg-muted-surface hover:text-foreground"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <EnquiryForm
              defaultType="wholesale_enquiry"
              title={`Request Bulk Quotation — ${product.name}`}
              description="Submit your required quantity and delivery location for a formal factory quotation."
              defaultProductSlug={product.slug}
              defaultEstimatedQuantity={String(quantity)}
              defaultQuantityUnit="Pack"
              defaultSubject={enquirySubject}
              showBusinessFields
            />
          </div>
        </div>
      )}
      <QuickLoginModal
        open={quickLoginOpen}
        onClose={() => setQuickLoginOpen(false)}
        redirectTo="/customer/checkout"
        title="Sign in to complete your order"
        description={`Continue with Google to instantly buy ${product.name} and view your full order details.`}
      />
    </div>
  );
}
