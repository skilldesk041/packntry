# Accessibility Standards (WCAG 2.2 AA Target)

- **Semantic HTML & Landmarks:** Proper `<header>`, `<nav>`, `<main>`, `<footer>`, `<table>`, `<dialog>`/`role="dialog"` (`aria-modal="true"`), and logical `h1`–`h3` hierarchy.
- **Focus & Keyboard:** Visible `:focus-visible` ring (`2px solid #14532D`), `Escape` closes dialogs and dropdowns, and dialogs restore focus on close.
- **Forms:** `FormField` binds `<label htmlFor>`, `aria-describedby` (description + error), and `aria-invalid` automatically.
- **Status & Feedback:** `StatusBadge` pairs color with a dot indicator and readable text label; `InlineAlert` uses `role="alert"` / `role="status"`.
- **Reduced Motion:** `src/styles/tokens.css` honors `@media (prefers-reduced-motion: reduce)`.
- **Limitations:** Automated DOM unit tests (`@testing-library/react`) do not replace manual screen-reader and live browser viewport audits.
