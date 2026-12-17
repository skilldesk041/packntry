# Product Master Architecture

## Centralized Operational Product Model

All future manufacturing, purchasing, inventory, quality control, sales, and accounting modules reference `manufacturing.products` and `manufacturing.product_variants` (never duplicating product masters).

## Tables (`manufacturing` schema)

- `product_categories` — Hierarchical categories with self-parent & cycle prevention.
- `measurement_units` — Base units and universal dimension conversions (`count`, `weight`, `length`, `area`, `volume`).
- `tax_masters` — Owner-configured GST/HSN/SAC rates (`hsn_sac_code` stored as string to preserve leading zeros).
- `product_attributes` — Configurable attribute definitions (`text`, `number`, `decimal`, `boolean`, `select`, `measurement`).
- `products` — Core product capabilities (`purchasable`, `sellable`, `manufacturable`, `inventory_tracked`, `batch_tracked`, `expiry_tracked`, `public_catalogue_eligible`) + optional link to `public_products`.
- `product_variants` — Unique SKU (concurrency-safe via `factory_profiles.next_sku_seq`), barcode, reference costs, and retail/wholesale/min prices.
- `product_packaging` — Product-specific packaging conversions to the base unit.
- `product_price_history` — Immutable price change log.

## Exact Arithmetic (`src/modules/manufacturing/product-math.ts`)

- `convertToBaseQuantity`, `calculatePricingPreview`, and `calculateTaxBreakdown` use scaled `BigInt` decimal arithmetic (zero float drift).
