"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Layers,
  Maximize2,
  MessageCircle,
  Package,
  Share2,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { KeyValueList } from "@/components/data-display/DetailView";
import { EnquiryForm } from "@/components/public/EnquiryForm";
import { Button } from "@/components/ui/Button";
import { cn, formatINR } from "@/lib/utils";
import type {
  PublicProductDetail,
  PublicProductSummary,
} from "@/modules/commerce/public-catalogue";

type DetailTab = "description" | "specifications" | "packaging";

export function ProductDetailClient({
  product,
  related,
  whatsappNumber,
}: {
  product: PublicProductDetail;
  related: PublicProductSummary[];
  whatsappNumber: string | null;
}) {
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0] ?? "");
  const [orderUnit, setOrderUnit] = useState("Carton");
  const [quantity, setQuantity] = useState("1");
  const [activeTab, setActiveTab] = useState<DetailTab>("description");
  const [mobileAccordion, setMobileAccordion] = useState<DetailTab | null>("description");
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const images = product.images;
  const activeImage = images[selectedImageIdx] ?? null;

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

  function handleShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (!url) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      });
    }
  }

  const cleanWhatsapp = whatsappNumber ? whatsappNumber.replace(/[^\d]/g, "") : "";
  const whatsappUrl =
    cleanWhatsapp.length >= 10
      ? `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
          `Hello Packntry, I am interested in ${product.name}${selectedVariant ? ` (${selectedVariant})` : ""} — Quantity: ${quantity} ${orderUnit}. Please share quotation details.`
        )}`
      : null;

  const quickSpecs = [
    ...(product.materialInfo ? [{ label: "Material", value: product.materialInfo }] : []),
    ...product.specifications.slice(0, 3),
  ];

  const enquirySubject = `${product.name}${selectedVariant ? ` (${selectedVariant})` : ""}`;

  return (
    <div className="space-y-10 pb-20 lg:pb-0">
      {/* Main 3-Column Product Detail Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-5">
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
                      "relative h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius-md)] border bg-surface transition-colors",
                      selectedImageIdx === idx
                        ? "border-brand-primary ring-2 ring-brand-primary/20"
                        : "border-border hover:border-brand-primary/60"
                    )}
                  >
                    <Image
                      src={img.url}
                      alt={img.alt || `${product.name} thumbnail ${idx + 1}`}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="relative flex-1 overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface">
              <div className="relative aspect-square w-full bg-muted-surface">
                {activeImage ? (
                  <Image
                    src={activeImage.url}
                    alt={activeImage.alt || product.name}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 460px"
                    className="object-cover transition-opacity duration-200"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Package className="h-12 w-12" aria-hidden="true" />
                    <span className="text-xs">Product image pending publication</span>
                  </div>
                )}
              </div>

              {activeImage && (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Open fullscreen image preview"
                  className="absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface/90 text-foreground shadow-sm transition-colors hover:bg-surface"
                >
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Center: Product Info & Variants */}
        <div className="space-y-5 lg:col-span-4">
          <div>
            <Link
              href={`/products?category=${encodeURIComponent(product.categorySlug)}`}
              className="inline-flex rounded-full bg-brand-light-green px-3 py-1 text-xs font-semibold text-brand-primary hover:underline"
            >
              {product.categoryName}
            </Link>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {product.shortDescription}
            </p>
          </div>

          <div className="border-y border-border py-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Pricing
            </p>
            <p className="mt-1 tabular-nums text-2xl font-bold text-foreground">
              {product.publicPriceInr ? formatINR(product.publicPriceInr) : "Request a Quote"}
            </p>
          </div>

          {product.variants.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Available Sizes / Variants
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.variants.map((variant) => (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => setSelectedVariant(variant)}
                    aria-pressed={selectedVariant === variant}
                    className={cn(
                      "rounded-[var(--radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors",
                      selectedVariant === variant
                        ? "border-brand-primary bg-brand-primary text-white"
                        : "border-border bg-surface text-foreground hover:border-brand-primary"
                    )}
                  >
                    {variant}
                  </button>
                ))}
              </div>
            </div>
          )}

          {quickSpecs.length > 0 && (
            <div className="grid grid-cols-2 gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
              {quickSpecs.map((spec) => (
                <div key={spec.label}>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {spec.label}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-foreground">{spec.value}</p>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Product Link</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Sticky Quote Card */}
        <div className="lg:col-span-3">
          <div className="rounded-[var(--radius-xl)] border border-border bg-surface p-5 shadow-sm lg:sticky lg:top-24">
            <h2 className="text-lg font-bold text-foreground">Request a Quote</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Share your required quantity and packaging preference for quotation.
            </p>

            <div className="mt-4 space-y-3">
              {selectedVariant && (
                <div className="rounded-[var(--radius-md)] bg-background px-3 py-2 text-xs">
                  <span className="text-muted-foreground">Selected Variant: </span>
                  <span className="font-semibold text-foreground">{selectedVariant}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="quote-qty"
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Quantity
                  </label>
                  <input
                    id="quote-qty"
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm tabular-nums text-foreground focus:border-brand-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="quote-unit"
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Order Unit
                  </label>
                  <select
                    id="quote-unit"
                    value={orderUnit}
                    onChange={(e) => setOrderUnit(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-2.5 text-sm text-foreground focus:border-brand-primary focus:outline-none"
                  >
                    <option value="Carton">Carton</option>
                    <option value="Packet">Packet</option>
                    <option value="Piece">Piece</option>
                  </select>
                </div>
              </div>

              <Button
                fullWidth
                size="lg"
                className="gap-2"
                onClick={() => setEnquiryModalOpen(true)}
              >
                <span>Enquire Now</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-brand-primary px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-brand-light-green/50"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Chat on WhatsApp</span>
                </a>
              )}
            </div>

            <ul className="mt-5 space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
                <span>Bulk &amp; wholesale enquiries</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
                <span>Distributor supply support</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Desktop Information Tabs */}
      <section className="hidden rounded-[var(--radius-xl)] border border-border bg-surface lg:block">
        <div
          role="tablist"
          aria-label="Product information"
          className="flex border-b border-border px-4"
        >
          {[
            { id: "description" as const, label: "Description", icon: Layers },
            { id: "specifications" as const, label: "Specifications", icon: ClipboardCheck },
            { id: "packaging" as const, label: "Packaging & Sizes", icon: Package },
          ].map((tab) => {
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
                  "inline-flex items-center gap-2 border-b-2 px-5 py-4 text-sm font-semibold transition-colors",
                  active
                    ? "border-brand-primary text-brand-primary"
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
            <div className="prose-sm max-w-none space-y-3 text-sm leading-relaxed text-muted-foreground">
              <h2 className="text-lg font-semibold text-foreground">Product Overview</h2>
              <p>{product.description}</p>
            </div>
          )}

          {activeTab === "specifications" && (
            <div>
              <h2 className="mb-4 text-lg font-semibold text-foreground">
                Published Specifications
              </h2>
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
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-foreground">Packaging &amp; Variants</h2>
              <p className="text-sm text-muted-foreground">
                {product.packagingInfo ||
                  "Packaging configuration details are confirmed during wholesale quotation."}
              </p>
              {product.variants.length > 0 && (
                <p className="text-sm text-foreground">
                  <span className="font-semibold">Available Variants: </span>
                  {product.variants.join(", ")}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Mobile Accordions */}
      <section className="divide-y divide-border rounded-[var(--radius-xl)] border border-border bg-surface lg:hidden">
        {(
          [
            {
              id: "description" as const,
              title: "Description",
              body: product.description,
            },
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
              title: "Packaging & Sizes",
              body:
                product.packagingInfo ||
                (product.variants.length > 0
                  ? `Variants: ${product.variants.join(", ")}`
                  : "Packaging details confirmed on quotation."),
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
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-foreground"
              >
                <span>{sec.title}</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-muted-foreground transition-transform duration-200",
                    isOpen && "rotate-180 text-brand-primary"
                  )}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">
                  {sec.body}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="border-t border-border pt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground">Related Products</h2>
            <Link
              href={`/products?category=${encodeURIComponent(product.categorySlug)}`}
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-primary hover:underline"
            >
              <span>View all {product.categoryName}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => {
              const firstImg = item.images[0];
              return (
                <Link
                  key={item.id}
                  href={`/products/${encodeURIComponent(item.slug)}`}
                  className="group flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface transition-[border-color,box-shadow] duration-200 hover:border-brand-primary hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted-surface">
                    {firstImg ? (
                      <Image
                        src={firstImg.url}
                        alt={firstImg.alt || item.name}
                        fill
                        sizes="280px"
                        className="object-cover transition-transform duration-200 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted-foreground">
                        <Package className="h-8 w-8" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-semibold text-foreground">{item.name}</h3>
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                      {item.shortDescription}
                    </p>
                    <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-primary">
                      <span>Enquire Now</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Enquiry Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-foreground">{product.name}</p>
            <p className="text-[11px] text-muted-foreground">
              {product.publicPriceInr ? formatINR(product.publicPriceInr) : "Request Quote"}
            </p>
          </div>
          <Button size="sm" onClick={() => setEnquiryModalOpen(true)}>
            Enquire Now
          </Button>
        </div>
      </div>

      {/* Fullscreen Image Lightbox */}
      {lightboxOpen && activeImage && (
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
              sizes="100vw"
              className="object-contain"
            />
          </div>
        </div>
      )}

      {/* Enquiry Modal */}
      {enquiryModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Product enquiry form"
        >
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[var(--radius-xl)] bg-surface shadow-xl">
            <button
              type="button"
              aria-label="Close enquiry modal"
              onClick={() => setEnquiryModalOpen(false)}
              className="absolute right-4 top-4 z-10 rounded-md p-1.5 text-muted-foreground hover:bg-muted-surface hover:text-foreground"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <EnquiryForm
              defaultType="product_enquiry"
              title={`Enquire About ${product.name}`}
              description="Submit your contact details and quantity requirements to request a formal quotation."
              defaultProductSlug={product.slug}
              defaultEstimatedQuantity={quantity}
              defaultQuantityUnit={orderUnit}
              defaultSubject={enquirySubject}
              showBusinessFields
            />
          </div>
        </div>
      )}
    </div>
  );
}
