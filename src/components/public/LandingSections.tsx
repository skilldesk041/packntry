import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Factory,
  Handshake,
  Headphones,
  Laptop,
  Layers,
  Leaf,
  Package,
  PackageCheck,
  Play,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  Users,
  Utensils,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/Feedback";
import { RevealOnScroll } from "@/components/motion/MotionPrimitives";
import { FAQAccordion, type FaqItem } from "@/components/public/FAQAccordion";
import { LandingProductCard } from "@/components/public/LandingProductCard";
import { MarketplaceFeaturedGrid } from "@/components/public/MarketplaceFeaturedGrid";
import {
  MarketplaceHeroCarousel,
  MarketplaceHeroPromoStack,
} from "@/components/public/MarketplaceHeroCarousel";
import { Button } from "@/components/ui/Button";
import { CalendlyCarousel, type CarouselItem } from "@/components/ui/connected-carousel";
import type {
  PublicCategorySummary,
  PublicProductSummary,
} from "@/modules/commerce/public-catalogue";

export interface VerifiedTestimonial {
  id: string;
  customerName: string;
  businessName: string;
  category?: string;
  quote: string;
  photoUrl?: string;
}

const VALUE_PROPOSITIONS = [
  {
    icon: Factory,
    title: "Manufacturing",
    description: "In-house production focus for disposable paper and food packaging products.",
  },
  {
    icon: Layers,
    title: "Product Range",
    description: "Cups, plates, bowls, glasses, food trays, containers, and packaging supplies.",
  },
  {
    icon: Package,
    title: "Wholesale Solutions",
    description: "Structured bulk enquiry and quotation support for trade and foodservice buyers.",
  },
  {
    icon: Handshake,
    title: "Business Support",
    description: "Dedicated enquiry handling and Mera Vyapar business management software.",
  },
];

const PROCESS_STAGES = [
  {
    step: "01",
    icon: Layers,
    title: "Raw Material Selection",
    description: "Selecting suitable paperboard and food-contact packaging materials.",
  },
  {
    step: "02",
    icon: Factory,
    title: "Manufacturing",
    description: "Controlled forming and conversion workflows in our factory operations.",
  },
  {
    step: "03",
    icon: ClipboardCheck,
    title: "Quality Inspection",
    description: "Batch-level dimensional, finish, and hygiene inspection checks.",
  },
  {
    step: "04",
    icon: PackageCheck,
    title: "Packaging",
    description: "Protective case packing designed for wholesale and retail handling.",
  },
  {
    step: "05",
    icon: Truck,
    title: "Dispatch",
    description: "Coordinated order dispatch preparation for trade and business buyers.",
  },
];

const WHOLESALE_AUDIENCES = [
  {
    icon: Store,
    title: "Retailers",
    description: "Consistent packaging supply for retail counters and local stores.",
  },
  {
    icon: Package,
    title: "Wholesale Buyers",
    description: "Bulk packaging enquiries with structured quotation workflows.",
  },
  {
    icon: Users,
    title: "Distributors",
    description: "Regional trade supply backed by transparent application review.",
  },
  {
    icon: Utensils,
    title: "Restaurants & Cafes",
    description: "Food-service cups, bowls, trays, and takeaway containers.",
  },
  {
    icon: Sparkles,
    title: "Caterers & Events",
    description: "Reliable disposable tableware for catering and event operations.",
  },
];

const WHY_CHOOSE_ITEMS = [
  {
    icon: Factory,
    title: "Manufacturing-Focused Business",
    description: "Direct operational focus on disposable paper and packaging products.",
  },
  {
    icon: Layers,
    title: "Product Variety",
    description: "Expanding range across cups, plates, bowls, glasses, trays, and containers.",
  },
  {
    icon: Package,
    title: "Wholesale-Oriented Solutions",
    description: "Clear B2B quotation and bulk enquiry handling without guesswork.",
  },
  {
    icon: ShieldCheck,
    title: "Business Support",
    description: "Structured communication from initial enquiry through order coordination.",
  },
  {
    icon: Laptop,
    title: "Technology Integration",
    description: "Independent Mera Vyapar software division supporting modern business operations.",
  },
  {
    icon: Building2,
    title: "Long-Term Relationships",
    description: "Built for dependable trade partnerships with retailers and distributors.",
  },
];

export const DEFAULT_LANDING_FAQS: FaqItem[] = [
  {
    id: "products",
    question: "What packaging products does Packntry offer?",
    answer:
      "Packntry focuses on disposable paper and packaging products including paper cups, paper plates, paper bowls, paper glasses, food trays, food containers, and related packaging supplies.",
  },
  {
    id: "wholesale-quote",
    question: "How can I request a wholesale quotation?",
    answer:
      "You can submit your product requirements, estimated quantities, and business contact details through our Wholesale & Business Enquiry page (/business), and our team will review your request.",
  },
  {
    id: "distributor",
    question: "How can I apply to become a distributor?",
    answer:
      "Complete the Distributor Application form (/distributors) with your business profile and intended service area. All applications are reviewed by Packntry administration.",
  },
  {
    id: "mera-vyapar",
    question: "What is Mera Vyapar?",
    answer:
      "Mera Vyapar is Packntry's independent business billing and ERP software product designed to help businesses manage invoicing, inventory, sales, purchases, and reporting.",
  },
  {
    id: "specifications",
    question: "How can I enquire about product specifications?",
    answer:
      "Browse published products in our Product Catalogue (/products) or send a specification enquiry directly through the Contact (/contact) or Business Enquiry (/business) forms.",
  },
];

const PACKAGING_USE_CASE_SLIDES: CarouselItem[] = [
  {
    id: "cafes-beverage",
    stat: "Cafes & Beverage Chains",
    quote:
      "Leak-resistant single and double-wall paper cups, ripple cups, and cold beverage glasses engineered for high-volume hot and cold service.",
    author: "Paper Cups & Glasses",
    role: "Food-Grade PE Coated • Custom & Plain Stock",
    defaultImage: "/images/landing/hero-packaging.jpg",
    selectedImage: "/images/landing/hero-packaging.jpg",
    alt: "Packntry disposable paper cups and beverage packaging",
  },
  {
    id: "restaurants-cloud-kitchens",
    stat: "Restaurants & Cloud Kitchens",
    quote:
      "Sturdy food trays, paper bowls, and takeaway containers designed to protect meal presentation during local and regional delivery.",
    author: "Food Trays & Bowls",
    role: "Takeaway Ready • Hygienic Batch Packing",
    defaultImage: "/images/landing/manufacturing-process.jpg",
    selectedImage: "/images/landing/manufacturing-process.jpg",
    alt: "Packntry food packaging manufacturing and quality control",
  },
  {
    id: "wholesale-distributors",
    stat: "Wholesale & Distributors",
    quote:
      "Consistent master-carton counts, MOQ-based trade pricing, and reliable factory dispatch for regional supply partners.",
    author: "Bulk Carton Supply",
    role: "MOQ Pricing • GST-Compliant Invoicing",
    defaultImage: "/images/landing/hero-packaging.jpg",
    selectedImage: "/images/landing/hero-packaging.jpg",
    alt: "Packntry bulk wholesale carton packaging",
  },
  {
    id: "catering-events",
    stat: "Catering & Event Hospitality",
    quote:
      "Compartment plates, serving bowls, and disposable tableware packed cleanly for large-scale gatherings and institutional catering.",
    author: "Plates & Event Packs",
    role: "High Rigidity GSM • Multi-Pack Options",
    defaultImage: "/images/landing/manufacturing-process.jpg",
    selectedImage: "/images/landing/manufacturing-process.jpg",
    alt: "Packntry disposable plates and catering supplies",
  },
  {
    id: "business-billing",
    stat: "Retail & Growing Businesses",
    quote:
      "Pair reliable packaging procurement with independent Mera Vyapar software for everyday billing, stock tracking, and business operations.",
    author: "Mera Vyapar Software",
    role: "Independent SaaS • vyapar.sbci.online",
    defaultImage: "/images/landing/mera-vyapar-showcase.jpg",
    selectedImage: "/images/landing/mera-vyapar-showcase.jpg",
    alt: "Mera Vyapar business management software showcase",
  },
];

export function PackagingSolutionsCarouselSection() {
  return (
    <section className="border-b border-border bg-background lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center">
      <div className="mx-auto w-full max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:py-16">
        <RevealOnScroll>
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
              Industry Applications
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Packaging Built for Every Business Use Case
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
              Explore how Packntry manufacturing, bulk supply, and Mera Vyapar support different
              commercial buyers.
            </p>
          </div>
        </RevealOnScroll>
        <div className="mt-8">
          <CalendlyCarousel
            items={PACKAGING_USE_CASE_SLIDES}
            autoPlayInterval={5500}
            pauseOnHover
          />
        </div>
      </div>
    </section>
  );
}

export function HeroSection({
  badge,
  heading,
  subheading,
}: {
  badge: string;
  heading: string;
  subheading: string;
}) {
  return (
    <section className="relative overflow-hidden bg-brand-deep text-white lg:flex lg:min-h-[calc(100svh-4rem)] lg:items-center">
      <div className="mx-auto grid max-w-[var(--public-max-width)] grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-24">
        <div className="lg:col-span-6">
          <p className="animate-hero-enter inline-flex items-center rounded-full border border-emerald-700/80 bg-brand-primary/70 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-100">
            {badge}
          </p>
          <h1
            className="animate-hero-enter mt-5 text-[clamp(2rem,4vw,3.35rem)] font-bold leading-[1.12] tracking-tight text-white"
            style={{ animationDelay: "80ms" }}
          >
            {heading}
          </h1>
          <p
            className="animate-hero-enter mt-5 max-w-xl text-base leading-relaxed text-emerald-100/90 sm:text-lg"
            style={{ animationDelay: "160ms" }}
          >
            {subheading}
          </p>
          <div
            className="animate-hero-enter mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5"
            style={{ animationDelay: "240ms" }}
          >
            <Link href="/products" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="w-full gap-2 bg-white text-brand-deep hover:bg-emerald-50 sm:w-auto"
              >
                <span>Explore Products</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/business" className="w-full sm:w-auto">
              <Button
                variant="outline"
                size="lg"
                className="w-full border-emerald-400/50 bg-transparent text-white hover:bg-emerald-900/60 hover:text-white sm:w-auto"
              >
                Get Wholesale Quote
              </Button>
            </Link>
          </div>
          <ul
            className="animate-hero-enter mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-emerald-100/90"
            style={{ animationDelay: "320ms" }}
          >
            {["Manufacturing", "Bulk Supply", "Business Support"].map((item) => (
              <li key={item} className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-emerald-800/80 bg-emerald-950 shadow-md">
            <div className="relative aspect-[16/10] w-full">
              <Image
                src="/images/landing/hero-packaging.jpg"
                alt="Disposable paper cups, food boxes, bowls, and kraft packaging products"
                fill
                priority
                fetchPriority="high"
                sizes="(max-width: 1024px) 100vw, 600px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ValuePropositionStrip() {
  return (
    <section className="border-b border-border bg-surface">
      <div className="mx-auto grid max-w-[var(--public-max-width)] grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:gap-8">
        {VALUE_PROPOSITIONS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="flex items-start gap-3.5">
              <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-brand-light-green text-brand-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">{item.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function CategoryShowcaseSection({ categories }: { categories: PublicCategorySummary[] }) {
  return (
    <section className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center lg:py-20">
      <RevealOnScroll>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Explore Our Product Range
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            Discover packaging products for different business requirements.
          </p>
        </div>
      </RevealOnScroll>

      <div className="mt-10">
        {categories.length === 0 ? (
          <EmptyState
            icon={<Package className="h-7 w-7" aria-hidden="true" />}
            title="Product Catalogue Pending Publication"
            description="Published product categories will appear here once configured through Packntry content management. You can still submit a custom business enquiry."
            action={
              <Link href="/business">
                <Button>Submit Business Enquiry</Button>
              </Link>
            }
          />
        ) : (
          <div
            className={
              categories.length === 1
                ? "mx-auto max-w-md"
                : categories.length === 2
                  ? "mx-auto grid max-w-3xl grid-cols-1 gap-5 sm:grid-cols-2"
                  : "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
            }
          >
            {categories.map((cat, idx) => (
              <RevealOnScroll key={cat.id} delayMs={idx * 60}>
                <Link
                  href={`/products?category=${encodeURIComponent(cat.slug)}`}
                  className="group flex h-full flex-col justify-between rounded-[var(--radius-lg)] border border-border bg-surface p-6 transition-[border-color,box-shadow,background-color] duration-200 hover:border-brand-primary hover:bg-brand-light-green/40 hover:shadow-md"
                >
                  <div>
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] bg-brand-light-green text-brand-primary transition-transform duration-200 group-hover:scale-105">
                      <Package className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-foreground">{cat.name}</h3>
                    {cat.description && (
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {cat.description}
                      </p>
                    )}
                  </div>
                  <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-primary">
                    <span>Explore category</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </RevealOnScroll>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function FeaturedProductsSection({ products }: { products: PublicProductSummary[] }) {
  if (products.length === 0) return null;

  return (
    <section className="border-y border-border bg-surface lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center">
      <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:py-24">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
              Published Highlights
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
              Featured Packaging Products
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-primary hover:underline"
          >
            <span>View all products</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {products.map((product) => (
            <LandingProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutPackntrySection({ heading, body }: { heading: string; body: string }) {
  return (
    <section className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center lg:py-20">
      <RevealOnScroll>
        <div className="grid grid-cols-1 gap-8 rounded-[var(--radius-xl)] border border-border bg-surface p-8 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
              About Packntry
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {heading}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">{body}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/about">
                <Button variant="outline">Read About Packntry</Button>
              </Link>
              <Link href="/quality">
                <Button variant="ghost">Quality &amp; Standards</Button>
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-5">
            {[
              "Packaging Manufacturing",
              "Wholesale & Retail Supply",
              "Distributor Opportunities",
              "Mera Vyapar Business Tech",
            ].map((pillar) => (
              <div
                key={pillar}
                className="rounded-[var(--radius-md)] border border-border bg-background p-4"
              >
                <CheckCircle2 className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-foreground">{pillar}</p>
              </div>
            ))}
          </div>
        </div>
      </RevealOnScroll>
    </section>
  );
}

export function ManufacturingShowcaseSection({ videoUrl }: { videoUrl: string | null }) {
  return (
    <section className="border-y border-border bg-surface lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center">
      <div className="mx-auto grid max-w-[var(--public-max-width)] grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-24">
        <RevealOnScroll variant="slide-in" className="lg:col-span-6">
          <div className="overflow-hidden rounded-[var(--radius-xl)] border border-border bg-background shadow-sm">
            <div className="relative aspect-[16/10] w-full">
              <Image
                src="/images/landing/manufacturing-process.jpg"
                alt="Paper packaging manufacturing line and roll conversion"
                fill
                sizes="(max-width: 1024px) 100vw, 600px"
                className="object-cover"
              />
            </div>
          </div>
        </RevealOnScroll>

        <RevealOnScroll className="lg:col-span-6">
          <p className="inline-flex rounded-full bg-brand-light-green px-3 py-1 text-xs font-semibold text-brand-primary">
            Our Manufacturing
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            From Raw Material to Ready Packaging.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Packntry operates an in-house manufacturing division focused on disposable paper
            products, combining structured raw material handling, forming, inspection, and
            protective packing.
          </p>
          <ul className="mt-6 space-y-3 text-sm text-foreground">
            {[
              "Single-factory operational focus with controlled production workflows",
              "Dedicated quality checks before packaging and dispatch",
              "Structured wholesale and distributor enquiry coordination",
            ].map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/manufacturing">
              <Button className="gap-2">
                <span>Explore Manufacturing</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            {videoUrl ? (
              <a href={videoUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="gap-2">
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>Watch Manufacturing Process</span>
                </Button>
              </a>
            ) : null}
          </div>
        </RevealOnScroll>
      </div>
    </section>
  );
}

export function ProcessTimelineSection() {
  return (
    <section className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center lg:py-20">
      <RevealOnScroll>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
            Production Workflow
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Quality &amp; Manufacturing Process
          </h2>
        </div>
      </RevealOnScroll>

      <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-5">
        {PROCESS_STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <RevealOnScroll key={stage.step} delayMs={idx * 70}>
              <div className="h-full rounded-[var(--radius-lg)] border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-brand-light-green text-brand-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="font-heading text-xs font-bold text-muted-foreground">
                    {stage.step}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-foreground">{stage.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {stage.description}
                </p>
              </div>
            </RevealOnScroll>
          );
        })}
      </div>
    </section>
  );
}

export function WholesaleSolutionsSection() {
  return (
    <section className="bg-brand-deep text-white lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center">
      <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:py-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <RevealOnScroll className="lg:col-span-5">
            <p className="inline-flex rounded-full border border-emerald-700 bg-brand-primary/60 px-3 py-1 text-xs font-semibold text-emerald-100">
              For Retailers, Distributors &amp; Businesses
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Buy in Bulk. Grow Your Business.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-emerald-100/85">
              Connect directly with Packntry for bulk packaging enquiries, structured quotations,
              and ongoing wholesale supply tailored to your business requirements.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/business">
                <Button className="gap-2 bg-white text-brand-deep hover:bg-emerald-50">
                  <span>Get Wholesale Quote</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link href="/business">
                <Button
                  variant="outline"
                  className="border-emerald-400/50 bg-transparent text-white hover:bg-emerald-900/60 hover:text-white"
                >
                  Business Enquiry
                </Button>
              </Link>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            {WHOLESALE_AUDIENCES.map((audience) => {
              const Icon = audience.icon;
              return (
                <Link
                  key={audience.title}
                  href="/business"
                  className="group rounded-[var(--radius-lg)] border border-emerald-800 bg-brand-primary/40 p-5 transition-[border-color,background-color] duration-200 hover:border-emerald-500 hover:bg-brand-primary/70"
                >
                  <div className="flex items-center justify-between">
                    <Icon className="h-5 w-5 text-emerald-300" aria-hidden="true" />
                    <ArrowRight
                      className="h-4 w-4 text-emerald-300/70 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-white"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-white">{audience.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/80">
                    {audience.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function DistributorPartnershipSection() {
  return (
    <section className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center lg:py-20">
      <RevealOnScroll>
        <div className="grid grid-cols-1 items-center gap-8 rounded-[var(--radius-xl)] border border-border bg-brand-light-green/50 p-8 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
              Distributor Opportunities
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Grow With Packntry.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Interested in distributing Packntry packaging products in your area? Submit a
              distributor application with your business background and intended service region for
              administrative review.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/distributors">
                <Button size="lg" className="gap-2">
                  <span>Become a Distributor</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link href="/contact">
                <Button variant="outline" size="lg">
                  Contact Team
                </Button>
              </Link>
            </div>
          </div>
          <div className="space-y-3 lg:col-span-5">
            {[
              {
                title: "Product Supply Opportunities",
                desc: "Access Packntry's disposable paper and packaging product lines.",
              },
              {
                title: "Business Enquiry Support",
                desc: "Direct coordination for specification and quotation requests.",
              },
              {
                title: "Structured Application Review",
                desc: "Every application is evaluated transparently by Packntry administration.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-[var(--radius-md)] border border-border bg-surface p-4"
              >
                <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </RevealOnScroll>
    </section>
  );
}

export function MeraVyaparShowcaseSection({
  promo,
  demoUrl,
}: {
  promo: {
    badgeText: string;
    headline: string;
    description: string;
    disclaimer: string;
    imageUrl: string;
    registerCtaLabel: string;
    registerUrl: string;
    accessCtaLabel: string;
    accessUrl: string;
  };
  demoUrl?: string | null;
}) {
  return (
    <section
      className="border-y border-border bg-surface"
      aria-labelledby="mera-vyapar-promo-heading"
    >
      <div className="mx-auto grid max-w-[var(--public-max-width)] grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-24">
        <RevealOnScroll variant="scale-in" className="lg:col-span-6">
          <div className="overflow-hidden rounded-[var(--radius-xl)] border border-border bg-background shadow-sm">
            <div className="relative aspect-[16/10] w-full">
              <Image
                src={promo.imageUrl}
                alt="Mera Vyapar business management and billing software dashboard preview"
                fill
                sizes="(max-width: 1024px) 100vw, 600px"
                className="object-cover"
              />
            </div>
          </div>
        </RevealOnScroll>

        <RevealOnScroll className="lg:col-span-6">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-light-green px-3 py-1 text-xs font-semibold text-brand-primary">
            <Laptop className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{promo.badgeText}</span>
          </p>
          <h2
            id="mera-vyapar-promo-heading"
            className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
          >
            {promo.headline}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            {promo.description}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              "GST Billing & Invoicing",
              "Real-Time Stock & Inventory",
              "Sales, Purchase & Party Ledgers",
              "Retail, Wholesale & Distributor Ready",
              "Business & Profit Reporting",
              "Independent Cloud Workspaces",
            ].map((feature) => (
              <div
                key={feature}
                className="flex items-center gap-2 rounded-[var(--radius-md)] border border-border bg-background px-3 py-2.5 text-sm font-medium text-foreground"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                <span>{feature}</span>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href={promo.registerUrl} target="_blank" rel="noopener noreferrer">
              <Button className="gap-2">
                <span>{promo.registerCtaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </a>
            <a href={promo.accessUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="outline">{promo.accessCtaLabel}</Button>
            </a>
            <Link href="/business-software">
              <Button variant="ghost">Learn More</Button>
            </Link>
            {demoUrl ? (
              <a href={demoUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="ghost" className="gap-2">
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>Watch Demo</span>
                </Button>
              </a>
            ) : null}
          </div>

          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{promo.disclaimer}</p>
        </RevealOnScroll>
      </div>
    </section>
  );
}

export function WhyChoosePackntrySection() {
  return (
    <section className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center lg:py-20">
      <RevealOnScroll>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
            Why Packntry
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Built for Practical Trade &amp; Business Operations
          </h2>
        </div>
      </RevealOnScroll>

      <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {WHY_CHOOSE_ITEMS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <RevealOnScroll key={item.title} delayMs={idx * 50}>
              <div className="h-full rounded-[var(--radius-lg)] border border-border bg-surface p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-brand-light-green text-brand-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-foreground">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            </RevealOnScroll>
          );
        })}
      </div>
    </section>
  );
}

export function VerifiedTestimonialsSection({
  testimonials,
}: {
  testimonials: VerifiedTestimonial[];
}) {
  if (testimonials.length === 0) return null;

  return (
    <section className="border-y border-border bg-surface lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center">
      <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground">
            What Our Partners Say
          </h2>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {testimonials.map((t) => (
            <blockquote
              key={t.id}
              className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-border bg-background p-6"
            >
              <p className="text-sm leading-relaxed text-foreground">&ldquo;{t.quote}&rdquo;</p>
              <footer className="mt-4 border-t border-border pt-4">
                <p className="text-sm font-semibold text-foreground">{t.customerName}</p>
                <p className="text-xs text-muted-foreground">
                  {t.businessName}
                  {t.category ? ` • ${t.category}` : ""}
                </p>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FaqSection({ faqs }: { faqs: FaqItem[] }) {
  return (
    <section className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center lg:py-20">
      <div className="mx-auto max-w-3xl">
        <RevealOnScroll>
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
              Common Questions
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Frequently Asked Questions
            </h2>
          </div>
        </RevealOnScroll>
        <div className="mt-8">
          <FAQAccordion items={faqs} />
        </div>
      </div>
    </section>
  );
}

export function FinalCtaSection() {
  return (
    <section className="border-t border-border bg-surface lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center">
      <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:py-20">
        <RevealOnScroll>
          <div className="rounded-[var(--radius-xl)] bg-brand-primary px-6 py-12 text-center text-white sm:px-12">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Let&apos;s Build Your Business Together.
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-base text-emerald-100">
              Connect with Packntry to discuss packaging products, wholesale requirements, or Mera
              Vyapar business software solutions.
            </p>
            <div className="mx-auto mt-8 flex max-w-xs flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
              <Link href="/contact" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="w-full bg-white text-brand-deep hover:bg-emerald-50 sm:w-auto"
                >
                  Contact Us
                </Button>
              </Link>
              <Link href="/business" className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full border-emerald-300/50 bg-transparent text-white hover:bg-brand-deep/40 hover:text-white sm:w-auto"
                >
                  Request a Quote
                </Button>
              </Link>
              <Link href="/distributors" className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full border-emerald-300/50 bg-transparent text-white hover:bg-brand-deep/40 hover:text-white sm:w-auto"
                >
                  Become a Distributor
                </Button>
              </Link>
            </div>
          </div>
        </RevealOnScroll>
      </div>
    </section>
  );
}

const MARKETPLACE_HIGHLIGHTS = [
  {
    icon: Truck,
    title: "Delivery Coordination",
    subtitle: "Confirmed at checkout",
  },
  {
    icon: ShieldCheck,
    title: "Secure Checkout",
    subtitle: "Server-verified orders",
  },
  {
    icon: Factory,
    title: "Factory Supply",
    subtitle: "Direct manufacturer focus",
  },
  {
    icon: Leaf,
    title: "Packaging Focus",
    subtitle: "Paper & foodservice range",
  },
  {
    icon: Headphones,
    title: "Business Support",
    subtitle: "Bulk & custom enquiries",
  },
];

export function MarketplaceHeroSection({
  categories = [],
}: {
  categories?: PublicCategorySummary[];
}) {
  const sidebarCategories = categories.slice(0, 10);

  return (
    <section className="w-full bg-[#F6F8F7] pt-3 pb-2 sm:pt-4">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-3 px-3 sm:px-6 lg:grid-cols-[minmax(190px,16%)_1fr_minmax(220px,20%)]">
        {/* Left Category Sidebar (desktop) */}
        <aside
          aria-label="Product categories"
          className="hidden flex-col rounded-lg border border-[#E2E8E5] bg-white p-2 lg:flex"
        >
          <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-[#667085]">
            Categories
          </p>
          {sidebarCategories.length > 0 ? (
            <ul className="flex flex-1 flex-col gap-0.5">
              {sidebarCategories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/products?category=${encodeURIComponent(cat.slug)}`}
                    className="group flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-[13px] font-medium text-[#101828] transition-colors hover:bg-[#E8F5EC] hover:text-[#075532]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Package
                        className="h-4 w-4 shrink-0 text-[#075532]/80 group-hover:text-[#075532]"
                        aria-hidden="true"
                      />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <ChevronRight
                      className="h-3.5 w-3.5 shrink-0 text-[#98A2B3] group-hover:text-[#075532]"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-1 flex-col gap-1 px-1">
              <Link
                href="/products"
                className="flex items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium text-[#101828] hover:bg-[#E8F5EC] hover:text-[#075532]"
              >
                <span className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                  All Products
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-[#98A2B3]" aria-hidden="true" />
              </Link>
              <Link
                href="/business"
                className="flex items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium text-[#101828] hover:bg-[#E8F5EC] hover:text-[#075532]"
              >
                <span className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                  Bulk Orders
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-[#98A2B3]" aria-hidden="true" />
              </Link>
              <Link
                href="/manufacturing"
                className="flex items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium text-[#101828] hover:bg-[#E8F5EC] hover:text-[#075532]"
              >
                <span className="flex items-center gap-2">
                  <Factory className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                  Manufacturing
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-[#98A2B3]" aria-hidden="true" />
              </Link>
              <Link
                href="/software/mera-vyapar"
                className="flex items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium text-[#101828] hover:bg-[#E8F5EC] hover:text-[#075532]"
              >
                <span className="flex items-center gap-2">
                  <Laptop className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                  Mera Vyapar
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-[#98A2B3]" aria-hidden="true" />
              </Link>
            </div>
          )}
          <div className="mt-2 border-t border-[#F2F4F7] pt-2">
            <Link
              href="/products"
              className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-semibold text-[#075532] hover:bg-[#E8F5EC]"
            >
              <span>View All Products</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </aside>

        {/* Center Hero Carousel */}
        <MarketplaceHeroCarousel />

        {/* Right Promotional Cards */}
        <MarketplaceHeroPromoStack />
      </div>
    </section>
  );
}

export function MarketplaceServiceStrip() {
  return (
    <section className="w-full bg-[#F6F8F7] py-2">
      <div className="mx-auto max-w-[1440px] px-3 sm:px-6">
        <div className="grid grid-cols-2 divide-y divide-[#E2E8E5] overflow-hidden rounded-lg border border-[#E2E8E5] bg-white sm:grid-cols-3 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
          {MARKETPLACE_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-center gap-3 px-4 py-3">
                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F5EC] text-[#075532]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#101828]">{item.title}</p>
                  <p className="truncate text-[11px] text-[#667085]">{item.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function MarketplaceCategoryRow({ categories }: { categories: PublicCategorySummary[] }) {
  return (
    <section className="w-full bg-[#F6F8F7] py-5">
      <div className="mx-auto max-w-[1440px] px-3 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="h-5 w-1 rounded-full bg-[#075532]" aria-hidden="true" />
            <h2 className="font-heading text-xl font-bold tracking-tight text-[#101828]">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#075532] hover:underline sm:text-sm"
          >
            <span>View All Categories</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {categories.length === 0 ? (
          <div className="mt-4 rounded-lg border border-[#E2E8E5] bg-white p-6 text-center">
            <p className="text-sm font-medium text-[#101828]">
              Product categories are being updated.
            </p>
            <p className="mt-1 text-xs text-[#667085]">
              Browse our catalogue or submit a custom wholesale requirement.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Link href="/products">
                <Button size="sm">Browse Products</Button>
              </Link>
              <Link href="/business">
                <Button size="sm" variant="outline">
                  Bulk Enquiry
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10">
            {categories.slice(0, 10).map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${encodeURIComponent(cat.slug)}`}
                className="group flex flex-col items-center rounded-lg border border-[#E2E8E5] bg-white p-3 text-center transition-[border-color,box-shadow] duration-200 hover:border-[#075532] hover:shadow-sm"
              >
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-[#F6F8F7] text-[#075532] transition-colors group-hover:bg-[#E8F5EC]">
                  <Package className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="mt-2 line-clamp-2 text-[11px] font-semibold leading-tight text-[#101828] group-hover:text-[#075532] sm:text-xs">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function MarketplaceFeaturedProductsSection({
  products,
}: {
  products: PublicProductSummary[];
}) {
  if (products.length === 0) {
    return (
      <section className="w-full bg-[#F6F8F7] py-5">
        <div className="mx-auto max-w-[1440px] px-3 sm:px-6">
          <div className="rounded-lg border border-[#E2E8E5] bg-white p-8 text-center">
            <Package className="mx-auto h-8 w-8 text-[#075532]" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold text-[#101828]">
              Published Products Coming Soon
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#667085]">
              Approved factory products will appear here automatically once published. You can
              submit a direct wholesale requirement meanwhile.
            </p>
            <div className="mt-4">
              <Link href="/business">
                <Button size="sm">Request Wholesale Quote</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full bg-[#F6F8F7] py-5">
      <div className="mx-auto max-w-[1440px] px-3 sm:px-6">
        <MarketplaceFeaturedGrid products={products} />
      </div>
    </section>
  );
}
