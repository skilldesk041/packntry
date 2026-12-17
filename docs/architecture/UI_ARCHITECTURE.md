# UI Architecture

## Component Directory Structure

- `src/components/ui/` — `Button`, `Card`, `StatCard`, `StatusBadge`, `Dialog`, `ConfirmationDialog`, `DropdownMenu`
- `src/components/forms/` — `FormField`, `Label`, `FormDescription`, `FormError`, `Input`, `Textarea`, `Select`, `Checkbox`, `Switch`, `PasswordInput`, `SearchInput`, `NumberInput`
- `src/components/data-display/` — `DataTable`, `Pagination`, `DetailSection`, `KeyValueList`, `Avatar`
- `src/components/feedback/` — `InlineAlert`, `Spinner`, `Skeleton`, `EmptyState`, `ErrorState`
- `src/components/navigation/` — `Breadcrumbs`, `Tabs`, `BackButton`
- `src/components/layout/` — `PublicLayout`, `PortalLayout`, `AppSidebar`, `AppHeader`, `RootShell`
- `src/components/auth/` — `AuthForm`, `SignOutButton`, `ProtectedPortalShell`

## Layout Boundaries

- **Public Website (`/`):** Uses `PublicLayout` (`1280px` max width).
- **Private Portals (`/customer`, `/factory`, `/saas`, `/su`):** Reuse `PortalLayout` (`AppSidebar` + `AppHeader` + full-width operational `<main>`) driven by centralized `PORTAL_NAVIGATION` in `src/config/navigation.ts`.
- **Dev Showcase (`/dev/showcase`):** Development-only (`NODE_ENV === "production"` returns `404`).
