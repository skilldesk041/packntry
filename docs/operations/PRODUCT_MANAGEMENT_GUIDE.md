# Product Management & Import Guide

## SKU & Barcode Rules

- Leave `sku` blank during creation to generate a concurrency-safe `SKU-000001+` identifier.
- Barcodes are stored as strings (preserving leading zeros) and distinguish `internal` vs `external` sources.

## Field-Level Cost Security

- Reference purchase and manufacturing costs are visible only to roles with `factory.products.cost.read`.
- CSV exports (`GET /api/factory/products/export`) sanitize formula prefixes (`=`, `+`, `-`, `@`) via `sanitizeCsvCell()`.

## Bulk Import

- `POST /api/factory/products/import` accepts 1–500 validated rows transactionally against existing `measurement_units` codes.
