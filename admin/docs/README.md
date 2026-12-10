# Admin documentation

`admin/` is the staff-facing content management app for the Leafclutch UK site:
a separate, form-first Next.js application that edits the public site through a
FastAPI contract. It is not the public site.

This page is the entry point. Start with [`ARCHITECTURE.md`](ARCHITECTURE.md) for
how the app is built, then [`AUTH.md`](AUTH.md) for the sign-in and session
model. [`DESIGN.MD`](DESIGN.MD) holds the UI contract. The backend contract is
authoritative for request and response shapes.

---

## Current state

| Area | State |
|------|-------|
| Pages and forms | Built. Server Components read live data through `lib/api/*`; writes go through server actions. |
| Auth / BFF | Implemented: password sign-in, TOTP enrolment and `aal2` verification, signed admin cookie, reset, invites, role-aware navigation. Needs a configured Supabase project. |
| Preview mode | `AUTH_PREVIEW=1` with no Supabase config lets a local checkout browse the panel with fixtures. Never active in production. |
| Dashboard | Composed from list endpoints (`lib/api/dashboard.ts`); it is not sample data. A single aggregate endpoint is proposed in [`dashboard-aggregate-endpoint.md`](dashboard-aggregate-endpoint.md). |
| Media | Upload, alt-text requirement, public/private visibility and signed URLs are wired through route handlers. |
| Tests | Vitest + Testing Library cover the logic, transport, screens and shell; Playwright runs five stub-backed journeys in `e2e/`. |
| Deployment | Nothing is deployed. Headers and cookie flags are configured; the CSP is report-only. |

Open defects and hardening items are listed in
[`SECURITY_REVIEW.MD`](SECURITY_REVIEW.MD). That file is the admin-only review;
backend findings are in `Backend/docs/security-review.md`.

---

## Reading paths

**New developer**
1. [`ARCHITECTURE.md`](ARCHITECTURE.md) — request paths, layers, where to add code.
2. [`AUTH.md`](AUTH.md) — sign-in, cookies, route protection, reset, invites.
3. [`DESIGN.MD`](DESIGN.MD) — tokens, components, patterns and accessibility rules.
4. `admin/AGENTS.md` — conventions, stack quirks, commands.
5. [`Leafclutch_UK_Website_PRD.md`](Leafclutch_UK_Website_PRD.md) — product intent.

**Reviewer or maintainer**
1. [`SECURITY_REVIEW.MD`](SECURITY_REVIEW.MD) — findings, controls already correct, fix order.
2. [`ARCHITECTURE.md`](ARCHITECTURE.md) §6 — where each guard belongs.
3. [`dashboard-aggregate-endpoint.md`](dashboard-aggregate-endpoint.md) — planned read consolidation.
4. [`PHASES.MD`](PHASES.MD) — roadmap and status.

**Product / delivery**
1. [`Leafclutch_UK_Website_PRD.md`](Leafclutch_UK_Website_PRD.md) — requirements.
2. [`PHASES.MD`](PHASES.MD) — phases and current status.
3. [`UPGRADE.MD`](UPGRADE.MD) — UI upgrade proposal (partly landed).

---

## Document map

| File | What it is | Status |
|------|------------|--------|
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | BFF design, request paths, layers, runtime assumptions | Current |
| [`AUTH.md`](AUTH.md) | Auth flows, cookies, guards, reset, invites, preview | Current |
| [`DESIGN.MD`](DESIGN.MD) | Design tokens, components, patterns, accessibility and governance | Current |
| [`SECURITY_REVIEW.MD`](SECURITY_REVIEW.MD) | Admin-only security and correctness review, with remediation status | Current |
| [`dashboard-aggregate-endpoint.md`](dashboard-aggregate-endpoint.md) | Proposal for one dashboard endpoint | Proposal |
| [`BACKEND_KNOWN_ISSUES.MD`](BACKEND_KNOWN_ISSUES.MD) | Backend bugs and follow-ups, index gaps and the dashboard endpoint contract | Current |
| [`PHASES.MD`](PHASES.MD) | Roadmap and phase status | Living |
| [`Leafclutch_UK_Website_PRD.md`](Leafclutch_UK_Website_PRD.md) | Product requirements | Reference |
| [`UPGRADE.MD`](UPGRADE.MD) | UI upgrade proposal | Partly landed |

For contract decisions use `Backend/docs/api.md` and
`Backend/docs/openapi.yaml`; regenerate `lib/api/schema.d.ts` with
`npm run types:api`.

---

## Repository layout (app)

```
admin/
├─ app/                     routes and layouts
│  ├─ (dashboard)/          authenticated shell: dashboard, sections, services,
│  │                        projects, proof, faqs, media, legal, enquiries,
│  │                        approvals, settings, users, audit
│  ├─ admin/                accept-invite, reset-password (public)
│  ├─ api/                  route handlers: auth, media, export
│  ├─ auth/confirm/         email confirmation exchange
│  ├─ login/, no-access/    public screens
│  └─ layout.tsx            root providers
├─ components/              ui/, layout/, shared/, providers/
├─ config/                  navigation, search, field registry
├─ features/                domain screens and editors
├─ hooks/                   shared client hooks
├─ lib/
│  ├─ actions/              "use server" wrappers with guards
│  ├─ api/                  server-only transport and resource modules
│  ├─ auth/                 session cookie, Supabase client, guards, throttle
│  └─ types/                app-side types
├─ tests/security/          Vitest security suites
├─ e2e/                     Playwright journeys
├─ proxy.ts                 middleware gate
└─ next.config.ts           security headers, caching flags
```

`Backend/` holds the FastAPI service and its contract; `Frontend/` is a
placeholder and does not contain the public site.

---

## Run it locally

```bash
cd admin
npm install
cp .env.example .env.local   # then fill in Supabase and API values
npm run dev                  # http://localhost:3000
```

Required for a real session: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`,
`API_ORIGIN`, `APP_BASE_URL`, and `BFF_SESSION_SECRET` (32+ characters) in
production. Without Supabase, set `AUTH_PREVIEW=1` to browse with fixtures.

| Command | Purpose |
|---------|---------|
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` / `format:check` | Prettier |
| `npm run test` / `test:watch` | Vitest |
| `npm run e2e` | Playwright journeys against the stub API |
| `npm run types:api` | Regenerate `lib/api/schema.d.ts` |

---

## Conventions

`admin/AGENTS.md` is the source of truth for how work is done: feature-first
layout, Server Components by default, registry-driven forms, Base UI (not
Radix), and the installed versions of Next, React, Zod, TanStack and Tiptap
(which differ from most examples online). Read it before changing code.
