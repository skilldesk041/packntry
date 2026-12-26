import { redirect } from "next/navigation";

export default function CheckoutRedirectPage() {
  redirect("/customer/checkout");
}
