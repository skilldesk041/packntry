import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout/PublicLayout";

export const metadata: Metadata = {
  title: "Frequently Asked Questions | PacknTry",
  description:
    "Answers about PacknTry packaging manufacturing, MOQ, GST billing, delivery, and Mera Vyapar.",
};

const FAQS = [
  {
    q: "What packaging products does PacknTry supply?",
    a: "PacknTry supplies paper cups, paper plates, paper bowls, paper glasses, food trays, disposable food containers, and commercial packaging materials.",
  },
  {
    q: "Do you support both retail and wholesale orders?",
    a: "Yes. Retail buyers can order standard packs, while approved wholesale buyers, restaurants, caterers, and distributors can order in bulk subject to SKU minimum order quantities (MOQ).",
  },
  {
    q: "Are GST tax invoices provided for business orders?",
    a: "Yes. Invoices include applicable HSN/SAC codes and automatically compute intra-state CGST + SGST or inter-state IGST based on place of supply.",
  },
  {
    q: "How do I track my order or shipment?",
    a: "Use the Track Order page with your order or shipment reference number to view real-time warehouse and delivery status updates.",
  },
  {
    q: "Is Mera Vyapar included inside my PacknTry account?",
    a: "No. Mera Vyapar (https://vyapar.sbci.online/) is an independently owned and operated business management and billing software platform. PacknTry provides links to help businesses discover and access it separately.",
  },
];

export default function FaqPage() {
  return (
    <PublicLayout>
      <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Help Center</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-foreground">
            Frequently Asked Questions
          </h1>
        </div>
        <div className="space-y-4">
          {FAQS.map((item) => (
            <div key={item.q} className="rounded-xl border border-border bg-surface p-5">
              <h2 className="font-semibold text-foreground">{item.q}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{item.a}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}
