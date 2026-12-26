import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CustomerWishlistClient } from "@/components/customer/CustomerWishlistClient";
import { getCustomerWishlist } from "@/modules/commerce/customer-portal-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Wishlist — Customer Portal",
  robots: { index: false, follow: false },
};

async function WishlistContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Fwishlist");
  }
  const items = await getCustomerWishlist(session.userId);
  return <CustomerWishlistClient initialItems={items} />;
}

export default function CustomerWishlistPage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading wishlist...</div>}
    >
      <WishlistContent />
    </Suspense>
  );
}
