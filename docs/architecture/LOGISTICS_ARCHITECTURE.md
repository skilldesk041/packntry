# PacknTry — Phase 14 Shipping, Logistics & Delivery Architecture

## 1. Overview & Domain Isolation

The PacknTry Shipping, Logistics & Delivery Management System (`Phase 14`) connects verified Phase 13 dispatch-ready/handed-over fulfillments to shipments, delivery partners, vehicles, delivery runs, OTP verification, Proof of Delivery (POD), COD collection & reconciliation, Return to Origin (RTO), and token-protected public tracking. All 19 tables are scoped by `organizationId` and isolated from unrelated manufacturers and the independent Mera Vyapar SaaS platform (`https://vyapar.sbci.online/`).

## 2. Shipping Rate & Serviceability Engine (`logistics-math.ts`)

- Validates PIN-code serviceability (`service_areas`) and COD eligibility locally without requiring paid geocoding APIs.
- Computes volumetric weight `(L * W * H) / divisor` and chargeable weight `max(actual, volumetric)`.
- Calculates base shipping charge, per-kg charge, free-shipping threshold, COD handling fee, and remote-area surcharge using BigInt scaled arithmetic (`paise`), preserving customer charge snapshots separately from actual delivery cost.

## 3. Inventory & Finance Boundaries

- **Inventory Boundary:** Shipments created from Phase 13 `handed_over` / `dispatch_ready` fulfillments never re-deduct warehouse stock on pickup. RTO shipments integrate with Phase 13 `return_receipts` (`inspection_pending`) and never auto-restock sellable inventory.
- **Finance Boundary:** `cod_collections` records partner collections with `settlement_status = 'pending_settlement'` until reconciled (`cod_reconciliations`), preparing clean contracts for Phase 15 Accounts & Finance.

## 4. Security Controls

- **OTP Verification:** Cryptographically random 6-digit OTPs stored only as `scrypt` hashes + salts (`delivery_verifications`), never exposed to delivery partners in plaintext, with expiration and attempt limits.
- **Delivery Partner Isolation:** `assertDeliveryPartnerShipmentAccess` restricts partner users strictly to their assigned shipments.
- **Public Tracking (`/track`, `/api/public/tracking`):** Requires both `trackingNumber` and `trackingToken` (`timingSafeEqual`) and strips all PII (phone numbers, full addresses, internal warehouse/partner details).
