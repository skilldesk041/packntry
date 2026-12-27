export function getOrderTabForStatusClient(
  status: string,
  paymentStatus: string
): "all" | "pending_payment" | "processing" | "shipped" | "delivered" | "cancelled" | "returns" {
  const s = status.toLowerCase();
  const p = paymentStatus.toLowerCase();
  if (
    s === "return_requested" ||
    s === "returned" ||
    s === "refund_processing" ||
    s === "refunded"
  ) {
    return "returns";
  }
  if (s === "cancelled") return "cancelled";
  if (s === "delivered") return "delivered";
  if (s === "dispatched" || s === "shipped" || s === "out_for_delivery") return "shipped";
  if (s === "payment_pending" || p === "pending" || p === "failed") return "pending_payment";
  return "processing";
}
