import type { Metadata } from "next";
import Link from "next/link";
import { PublicLayout } from "@/components/layout/PublicLayout";

export const metadata: Metadata = {
  title: "Packaging Insights & Updates | PacknTry Blog",
  description:
    "Guides on food-grade paper packaging, wholesale procurement, and supply chain reliability.",
};

const ARTICLES = [
  {
    title: "Choosing the Right GSM & Coating for Paper Cups and Food Containers",
    summary:
      "How beverage temperature, holding duration, and cup rim rigidity determine optimal paperboard specification for cafes and caterers.",
    tag: "Manufacturing",
  },
  {
    title: "Planning Bulk Packaging Inventory for HoReCa & Seasonal Demand",
    summary:
      "Using carton-to-piece unit conversions, MOQ planning, and safety stock thresholds to avoid last-minute packaging stockouts.",
    tag: "Supply Chain",
  },
  {
    title: "Understanding GST Invoicing & Place of Supply in B2B Packaging",
    summary:
      "How CGST/SGST and IGST apply to intra-state vs inter-state packaging dispatches and HSN classification.",
    tag: "Commerce",
  },
];

export default function BlogPage() {
  return (
    <PublicLayout>
      <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            PacknTry Knowledge Hub
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-foreground">
            Packaging &amp; Manufacturing Insights
          </h1>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {ARTICLES.map((post) => (
            <article
              key={post.title}
              className="rounded-xl border border-border bg-surface p-6 flex flex-col justify-between"
            >
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  {post.tag}
                </span>
                <h2 className="mt-2 font-semibold text-foreground">{post.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{post.summary}</p>
              </div>
              <Link
                href="/products"
                className="mt-4 text-xs font-semibold text-primary hover:underline"
              >
                Explore Related Products →
              </Link>
            </article>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}
