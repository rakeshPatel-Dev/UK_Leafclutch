# Leafclutch Admin

Content management for the Leafclutch UK website.

This is a separate, form-first Next.js application for the staff who edit the public site: page sections, services, projects, proof, FAQs, legal pages, site settings and media, plus enquiries, users and the audit log. It talks to FastAPI through a server-side BFF; the browser never receives a Supabase key.

## Current state

The screens are built against the checked-in contract but are fixture-driven: save, discard, filters and status changes are local, and no screen calls the API yet.

- `/login` is a UI preview: email and password → six-digit authenticator code → dashboard. It is not connected to Supabase, and there is no session cookie or route protection.
- Dashboard figures are sample data.
- `Backend/` has no implementation yet; the contract in `docs/backend-openapi.yaml` and `docs/api.md` is the source of truth.
- Brand logo files used by the UI live in `public/brand/`; the originals are in `assests/`.

## Stack

Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, shadcn/ui on Base UI, TanStack Query and Table, React Hook Form + Zod, Tiptap, Vitest and Playwright.

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>.

## Scripts

| Command                                   | Purpose                                             |
| ----------------------------------------- | --------------------------------------------------- |
| `npm run dev`                             | Development server on port 3000.                    |
| `npm run build` / `npm start`             | Production build and serve.                         |
| `npm run typecheck`                       | `tsc --noEmit`.                                     |
| `npm run lint` / `npm run lint:fix`       | ESLint.                                             |
| `npm run format` / `npm run format:check` | Prettier, including Tailwind class order.           |
| `npm run test` / `npm run test:watch`     | Vitest (no specs yet).                              |
| `npm run e2e` / `npm run e2e:ui`          | Playwright (no specs yet).                          |
| `npm run types:api`                       | Regenerate `lib/api/schema.d.ts` from the contract. |

## Structure

- `app/` — routes and layouts. The dashboard group is `app/(dashboard)`; sign-in is `app/login`.
- `features/` — domain screens and editors, grouped by area.
- `components/` — UI primitives (`ui/`), shell (`layout/`) and shared pieces.
- `lib/` — API transport, auth placeholder, content state, mock data and types.
- `config/` — navigation and the field registry that drives the forms.
- `docs/` — contract, deployment handoff and roadmap.

## Documentation

- `AGENTS.md` — conventions and boundaries for working in this app.
- `docs/api.md` + `docs/backend-openapi.yaml` — the API contract.
- `docs/DEPLOYMENT.MD` — Supabase and BFF handoff.
- `docs/PHASES.MD` — roadmap and current status.
