# Component Guidelines

## Mandatory Reuse Rule

Every future phase (Phases 05–18) **must reuse existing components** from `src/components/` before creating new primitives. Duplicate button, input, modal, table, or layout implementations are prohibited.

## Key Conventions

- **Icons:** Import only required icons from `lucide-react`. Do not mix icon libraries or use emojis for enterprise navigation.
- **Numeric & Financial Inputs:** Use `NumberInput` (`string` state) so `""` (empty) is never coerced to `"0"`. Format INR values with `formatINR()` from `src/lib/utils.ts`.
- **Data Tables:** `DataTable` accepts externally supplied data, sorting, and server-side `Pagination` (`10`, `25`, `50`, `100`). Never embed DB queries inside UI components.
- **Zero Dummy Policy:** `StatCard` and `DataTable` must use real data or genuine `EmptyState` / `ErrorState` / `unavailable` states.
