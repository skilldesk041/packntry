"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { LandingProductCard } from "@/components/public/LandingProductCard";
import { cn } from "@/lib/utils";
import type { PublicProductSummary } from "@/modules/commerce/public-catalogue";

type FilterTab = "all" | "new" | "wholesale";

export function MarketplaceFeaturedGrid({ products }: { products: PublicProductSummary[] }) {
  const [activeTab, setActiveTab] = useState<FilterTab>("all");

  const filtered = useMemo(() => {
    if (activeTab === "new") {
      return [...products].reverse();
    }
    if (activeTab === "wholesale") {
      return products.filter(
        (p) =>
          Boolean(p.packagingInfo) ||
          p.shortDescription.toLowerCase().includes("bulk") ||
          p.shortDescription.toLowerCase().includes("pack") ||
          p.shortDescription.toLowerCase().includes("carton")
      );
    }
    return products;
  }, [activeTab, products]);

  const displayed = filtered.length > 0 ? filtered : products;

  const tabs: { id: FilterTab; label: string }[] = [
    { id: "all", label: "All" },
    { id: "new", label: "New Arrivals" },
    { id: "wholesale", label: "Bulk Packs" },
  ];

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="h-5 w-1 rounded-full bg-[#075532]" aria-hidden="true" />
            <h2 className="font-heading text-xl font-bold tracking-tight text-[#101828]">
              Featured Products
            </h2>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="Filter featured products"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "rounded-full px-3.5 py-1 text-xs font-semibold transition-colors",
                  activeTab === tab.id
                    ? "bg-[#075532] text-white"
                    : "border border-[#E2E8E5] bg-white text-[#344054] hover:border-[#075532] hover:text-[#075532]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <Link
          href="/products"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#075532] hover:underline sm:text-sm"
        >
          <span>View All Products</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {activeTab === "wholesale" && filtered.length === 0 ? (
        <p className="mt-4 rounded-lg border border-[#E2E8E5] bg-[#F6F8F7] px-4 py-3 text-xs text-[#475467]">
          No dedicated bulk pack listings tagged yet — showing all published products below. Visit{" "}
          <Link href="/business" className="font-semibold text-[#075532] hover:underline">
            Wholesale Enquiry
          </Link>{" "}
          for carton pricing.
        </p>
      ) : null}

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:gap-4">
        {displayed.map((product) => (
          <LandingProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}
