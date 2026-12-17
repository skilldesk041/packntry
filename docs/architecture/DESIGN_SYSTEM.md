# Design System

## Authoritative Token Source

All design tokens are defined once in `src/styles/tokens.css` and mapped to Tailwind CSS in `src/app/globals.css`. Hardcoding repeated hex colors in components is prohibited.

## Approved Brand Palette & Semantic Variants

- **Primary:** `#14532D` (`--brand-primary`), hover `#166534`, foreground `#FFFFFF`
- **Secondary:** `#0F172A` (`--brand-secondary`), foreground `#FFFFFF`
- **Accent:** `#D97706` (`--brand-accent`)
- **Surfaces:** Background `#F8FAF7`, Surface `#FFFFFF`, Muted Surface `#F1F5F9`, Border `#E2E8F0`
- **WCAG AA Status Combinations:**
  - Success: `#15803D` on `#DCFCE7`
  - Warning: `#92400E` on `#FEF3C7`
  - Danger: `#B91C1C` on `#FEE2E2`
  - Info: `#1D4ED8` on `#DBEAFE`
  - Neutral: `#334155` on `#F1F5F9`

## Typography & Spacing

- **Headings:** `Manrope` (`--font-heading`)
- **Body:** `Inter` (`--font-sans`) with `tabular-nums` utility for financial/table numbers.
- **Spacing Scale:** 4px increments (`--space-1` = 4px through `--space-24` = 96px).
- **Dimensions:** Sidebar `256px` expanded / `72px` collapsed, Header `64px`, Public max-width `1280px`, Buttons `36px`/`40px`/`48px`, Inputs `40px`/`48px`.
