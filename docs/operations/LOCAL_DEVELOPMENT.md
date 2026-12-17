# Local Development Setup

## Prerequisites

- Node.js `v24.x` (verified on `v24.21.0`)
- npm `11.x` (verified on `11.19.0`)
- Git

## Setup

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000` for the public foundation shell, or `http://localhost:3000/api/health` for the health endpoint.

## Commands

- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript compiler (`tsc --noEmit`)
- `npm run format` / `npm run format:check` — Run Prettier
- `npm run test` — Run Vitest suite

## Troubleshooting

- **Env validation errors:** Ensure `NEXT_PUBLIC_APP_URL` (if set) is a valid URL and `LOG_LEVEL` is one of `debug | info | warn | error`.
- **Database not configured:** Expected in Phase 01; `/api/health` reports `database: "not_configured"`.
