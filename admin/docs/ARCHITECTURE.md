# Architecture — Leafclutch Admin

How the admin app is put together, derived from the source in `admin/`.

- Framework: Next.js 16 App Router, React 19, TypeScript strict.
- Scope: this document covers `admin/` only. The FastAPI service is described in
  `Backend/docs/backend.md`; its contract is `Backend/docs/api.md` and
  `Backend/docs/openapi.yaml`.
- Auth is covered separately in [`AUTH.md`](AUTH.md).

---

## 1. System shape

The admin is a **server-side BFF** in front of FastAPI. The browser never holds
a Supabase key or the API token.

```
Browser
  │  HTML / RSC payload, same-origin form posts
  ▼
Next.js (admin/)
  ├─ proxy.ts ─────────────── route gate, Supabase cookie refresh, token cleanup
  ├─ Server Components ────── read pages, requireSessionUser()
  ├─ Server Actions ───────── "use server" writes from client screens
  ├─ Route handlers ───────── /api/auth/*, media upload, CSV export, media file
  │
  ├─ lib/api/* (server-only) ─ authedRequest(), apiRequest(), cursor paging
  │      │  Authorization: Bearer <Supabase access token>
  ▼      ▼
FastAPI  /api/v1/*
  ├─ verifies the JWT and the role
  ├─ Postgres (content, users, audit, approvals)
  ├─ Supabase Auth (staff identity, TOTP)
  └─ Supabase Storage (media, signed URLs)
```

Two rules hold everywhere:

1. **No browser Supabase client.** `lib/auth/env.ts` states every value is
   server-only and must never be `NEXT_PUBLIC_`. Tokens live in HttpOnly
   cookies managed by `@supabase/ssr` (`lib/auth/supabase/server.ts`,
   `lib/auth/supabase/cookie-options.ts`).
2. **The backend is the authority on identity and role.** The signed admin
   cookie carries only `{sub, aal, exp}`; `requireSessionUser()` calls
   `GET /auth/me` and maps the backend's role (`lib/auth/server.ts:101-141`).

---

## 2. Request paths

| Kind | Entry point | Guard | Data path |
|------|-------------|-------|-----------|
| Page render | `app/(dashboard)/*/page.tsx` (Server Component) | `proxy.ts`, then `requireSessionUser()` in the layout/pages | `lib/api/*` → `authedRequest()` → FastAPI |
| Client read / filter / page | Client screen → server action in `lib/actions/*` | `requireSessionUser()` or `requireRole("admin")` inside the action | `lib/api/*` → `authedRequest()` |
| Content / user / enquiry write | Client form → server action | `requireRole("admin")` or `requireSessionUser()` | `lib/api/*` → FastAPI → `revalidatePath()` |
| Media upload (≤10 MB) | `POST /api/admin/media/upload` route handler | `sameOrigin()`, then `requireSessionUser()` (aal2) **before the body is read** | request upload URL → `PUT` to Storage → complete |
| Enquiry CSV export | `GET /api/admin/enquiries/export` | `requireSessionUser()`, then `role === "admin"` | FastAPI CSV, streamed back |
| Open a media file | `GET /api/admin/media/[id]/file` | `requireSessionUser()` | short-lived signed URL redirect |
| Auth | `app/api/auth/*`, `app/auth/confirm` | route-specific; all state-changing posts use `sameOrigin()` | Supabase Auth and/or FastAPI |

Route handlers are **outside** the proxy matcher
(`proxy.ts:136-140`), so each one re-checks the session itself. Server actions
also re-check, because a client can invoke an action directly.

---

## 3. Layers

| Path | Responsibility |
|------|----------------|
| `proxy.ts` | Middleware. Public-path allowlist, signed-cookie check, Supabase session refresh, recovery-code exchange, invite-token cookie, login redirects. |
| `app/` | Routes. `(dashboard)` is the authenticated shell; `login`, `no-access`, `admin/accept-invite`, `admin/reset-password`, `auth/confirm` are public. `api/` holds route handlers. |
| `features/` | Domain screens and editors (`content`, `dashboard`, `enquiries`, `faqs`, `policies`, `projects`, `proof`, `services`, `settings`, `auth`, `approvals`). |
| `components/` | `ui/` shadcn-on-Base-UI primitives, `layout/` shell, `shared/` cross-feature pieces, `providers/` client context. |
| `config/` | Navigation, search index, and the field registry that drives every form. |
| `lib/api/` | `server-only` transport and one module per resource. Generated types in `schema.d.ts`. |
| `lib/actions/` | `"use server"` wrappers. They add guards, call `lib/api/*`, and `revalidatePath()` after writes. |
| `lib/auth/` | Session cookie, Supabase server client, route helpers, throttle, audit. |

`lib/api/http.ts` is the only place that calls FastAPI. It prefixes
`/api/v1`, forwards the bearer token, sets a 30 s timeout, maps errors through
`toApiError()`, and never retries a write (`lib/api/http.ts:50-119`).

---

## 4. Rendering and client state

- **Server Components by default.** Add `"use client"` only for hooks, browser
  APIs or event handlers. The client boundary is per screen.
- `next.config.ts` enables `cacheComponents` and `partialPrefetching`; pages
  that read the session or the network export `const instant = false` (for
  example `app/(dashboard)/page.tsx:31`).
- **Reads are cached per session.** The page-facing loaders in `lib/api/*`
  (`loadCollection`, `loadSingleton`, `loadSections`, `listMedia`,
  `listMediaPage`, `listEnquiryPage`, `listAuditPage`, `listApprovals`,
  `loadApprovalTargets`, `listUsers`, `listInvites`, `loadPickerRecords`,
  `loadDashboard`) are `"use cache: private"` with `cacheLife({ stale: 60 })`,
  so a revisited screen renders from the client cache instead of a fresh server
  round trip. `"use cache: private"` forbids `connection()`, so those loaders no
  longer call it; the cookie read behind the token is the dynamic marker.
- **Writes revalidate their reads.** Content reads carry
  `cacheTag(contentTag(collection))`; every content write goes through
  `revalidateContent()` → `revalidatePath(path)` **and**
  `updateTag(tag)` for read-your-writes (`lib/actions/content.ts`). The `[id]`
  editor routes read the single record (`readContent`) instead of the cached
  list, so a freshly created record opens without waiting for the list cache.
- **Providers** (`app/layout.tsx`, `app/(dashboard)/layout.tsx`):
  - `QueryClientProvider` — 30 s stale time, one retry for network/5xx only,
    no mutation retries (`components/providers/app-providers.tsx`).
  - `SessionProvider` — the `SessionUser` resolved on the server.
  - `PickerRecordsProvider` — cross-screen picker records, seeded by the
    dashboard layout and cached for 5 minutes.
  - `ToastProvider` — sonner.
- **Query keys** live in `lib/api/query-keys.ts`. A mutation invalidates an
  exact key (list, detail, pickers) instead of the whole cache.
- The dashboard layout loads picker records with the session
  (`app/(dashboard)/layout.tsx:21`). Those records hydrate client pickers
  without a second request.

### Content reads are N+1 by design

List endpoints return summaries, not editable payloads. `loadCollection()`
reads the list, then one detail per record
(`lib/api/content.ts:63-72`). The same pattern appears in `loadPickerRecords()`
and `loadDashboard()`. This is acceptable while collections are tens of
records; `admin/docs/dashboard-aggregate-endpoint.md` proposes a single
dashboard endpoint to replace the dashboard's fan-out.

---

## 5. Content model

- **Collections** are the backend's union type
  (`lib/api/schema.d.ts:2853`): `page-sections`, `services`,
  `service-categories`, `projects`, `proof-items`, `faqs`, `legal-pages`,
  `products`, `site-settings`.
- **Content state is derived, not stored.** A version is only `draft` or
  `in_review`; the UI computes `published` and `unpublished_changes` from the
  draft/published version pointers (`lib/content-state.ts:27-38`).
- **Forms are registry-driven.** `config/*-fields.ts` describe labels, controls,
  limits and publish requirements. `features/content/field-renderer.tsx` maps a
  `FieldDefinition` to a control; `field-group-form.tsx` renders a group.
  Adding a field is a config change, not a bespoke component.
- **Cross-screen references** (a section's services, a project's images, a
  service's group) are stored as ids and resolved through the picker records
  (`lib/types/pickers.ts`, `lib/api/pickers.ts`).
- **Screens** map to collections in `config/content-kinds.ts` and
  `config/navigation.ts`; the same maps drive role-aware navigation and search
  (`config/search.ts`).

---

## 6. Server-side enforcement (where to add a check)

| Need | Put it in |
|------|-----------|
| Hide a route by role | `config/navigation.ts` (menu) **and** `requireRole()` in the page |
| Guard a write | The server action in `lib/actions/*` |
| Guard a route handler | The handler itself (the proxy does not match `/api`) |
| Add a FastAPI call | `lib/api/<resource>.ts`, using `authedRequest()` |
| Map an error for staff | `lib/api/errors.ts` (`describeApiError`) |
| Add a form field | The relevant `config/*-fields.ts` |

Defence in depth is deliberate: a hidden menu item is not authorisation, and a
server action is directly callable.

---

## 7. Runtime assumptions

- **Single BFF instance for the throttle.** `lib/auth/throttle.ts` keeps failed
  attempts in process memory; limits are per instance. Move to a shared store
  when the app scales horizontally (the file records this as a `shortcut:`).
- **Trusted client IP.** `clientIp()` prefers `TRUSTED_IP_HEADER` (for example
  `cf-connecting-ip`) and otherwise takes the **right-most**
  `X-Forwarded-For` entry (`lib/auth/route-helpers.ts:53-73`). Set the header
  your platform actually controls.
- **Same-origin posts need `APP_BASE_URL`.** `sameOrigin()` fails closed when
  the variable or the `Origin` header is missing
  (`lib/auth/route-helpers.ts:33-51`).
- **Media needs Storage.** Uploads request a signed URL from FastAPI, `PUT` the
  bytes to Storage, then complete the record. Public uploads require alt text.
- **Headers** are set in `next.config.ts`: `X-Frame-Options: DENY`, `nosniff`,
  referrer policy, Permissions-Policy, HSTS in production, and a
  **report-only** CSP. The inline theme script is why the CSP is not enforced
  yet (`next.config.ts:8-26`).

---

## 8. What is not here

- No public-site code. `Frontend/` is a placeholder.
- No browser Supabase client and no server-to-server service key.
- No background jobs. Revalidation, email and retention run in the backend.
- No admin E2E specs yet: `e2e/` is empty, and the `e2e` script passes when no
  test matches (`package.json`).
