# Leafclutch Admin

Content management for the Leafclutch UK website.

This is a separate, form-first Next.js application for the staff who edit the public site: page sections, services, projects, proof, FAQs, legal pages, site settings and media, plus enquiries, users and the audit log. It is designed to talk to FastAPI through a server-side BFF; the browser never receives a Supabase key.

## Current state

The screens read live data through the server-only transport in `lib/api/` and write through server actions in `lib/actions/`.

- Authentication is implemented in the BFF: Supabase password sign-in, first-time TOTP enrolment, `aal2` verification, `/auth/session`, `/auth/me`, a signed HttpOnly admin cookie, protected routes and role-aware navigation. It needs a configured Supabase project to run.
- Set `AUTH_PREVIEW=1` in a local `.env.local` to browse the panel with sample data when Supabase is absent. It is ignored in production and whenever Supabase is configured.
- The dashboard is composed from the list endpoints in `lib/api/dashboard.ts`; see `docs/dashboard-aggregate-endpoint.md` for the proposed single endpoint.
- Loading skeletons, empty states, a 404 page and route error boundaries are in place. `describeApiError` turns the contract's `401`, `403`, `409` and `503` responses into staff copy with the right next action.
- The backend contract in `Backend/docs/openapi.yaml` and `Backend/docs/api.md` is the source of truth. The BFF and deployment handoff is `Backend/docs/deployment.md`; nothing is deployed.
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
| `npm run test` / `npm run test:watch`     | Vitest; auth cookie specs exist.                    |
| `npm run e2e` / `npm run e2e:ui`          | Playwright (no specs yet).                          |
| `npm run types:api`                       | Regenerate `lib/api/schema.d.ts` from the contract. |

## Structure

- `app/` — routes and layouts. The dashboard group is `app/(dashboard)`; sign-in is `app/login`.
- `features/` — domain screens and editors, grouped by area.
- `components/` — UI primitives (`ui/`), shell (`layout/`) and shared pieces.
- `lib/` — API transport, BFF auth and session helpers, content state and types.
- `config/` — navigation and the field registry that drives the forms.
- `docs/` — roadmap, frontend plan, PRD and historical reference snapshots.

## Documentation

- `docs/README.md` — entry point and document map.
- `docs/ARCHITECTURE.md` — how the BFF, request paths and layers fit together.
- `docs/AUTH.md` — sign-in, TOTP, cookies, guards, reset and invites.
- `docs/DESIGN.MD` — tokens, component specs, interaction patterns and accessibility.
- `docs/SECURITY_REVIEW.MD` — admin-only security and correctness review.
- `AGENTS.md` — conventions and boundaries for working in this app.
- `Backend/docs/api.md` + `Backend/docs/openapi.yaml` — the API contract, shared with the backend; `lib/api/schema.d.ts` is generated from it.
- `Backend/docs/deployment.md` — Supabase and BFF handoff.
- `docs/PHASES.MD` — roadmap and current status.
