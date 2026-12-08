# Leafclutch UK Website: Admin Panel (CMS) Frontend Plan

Based on the merged PRD (sections 5, 6, 7, 11, 13). Packages assume a Next.js + React admin. Check versions and licences when installing.

---

## 1. Approach

- **Do not mirror the public site.** Build a separate, form-first admin that only borrows brand tokens (logo, colours, fonts).
- Editors need to find a field, change it and publish. They do not need a copy of the page layout.
- **Preview** is the one place to see the real site: a Preview button opens the actual draft on the public site in a private, noindex tab (SE-12).
- Layout, spacing, colours and typography stay in code. Text, images and links are editable from the admin.

---

## 2. Layout

### Overall shell

- **Left sidebar** (role-aware navigation)
- **Top bar** with the signed-in user, role and sign out
- **Main area** with the list or edit screen

### Sidebar items

| Item | Admin | Editor |
|---|---|---|
| Dashboard | Yes | Yes |
| Page sections | Yes | Yes (drafts only) |
| Services | Yes | Yes (drafts only) |
| Projects | Yes | Yes (drafts only) |
| Proof (figures, testimonials, logos) | Yes | Yes (drafts only) |
| FAQs | Yes | Yes (drafts only) |
| Media | Yes | Yes |
| Legal pages | Yes | Yes (drafts only) |
| Enquiries | Yes | No |
| Site settings | Yes | Yes (drafts only) |
| Users | Yes | No |
| Audit log | Yes | No |

The server enforces every permission (AD-2, SE-3). Hiding buttons in the UI is only a convenience.

### Screen types

**Dashboard**
- Items awaiting review
- New enquiries
- Approvals expiring soon
- Recently changed items

**List screens**
- Table with title, status badge (Draft / In review / Published), last changed by, last changed on
- Search, filters and sorting
- Row actions depend on role

**Edit screens**
- Form on the left, with grouped fields
- Sticky top bar: Save draft, Submit for review, Preview, Publish (Admin only)
- Side panel: status, version history, approval info, "last changed by / when"

**Special screens**
- Enquiry detail: status, internal notes, export, delete
- Media library: upload, alt text (required), public or private
- Approval records: who approved, when, expiry, withdraw
- Users: invite, change role, deactivate
- Audit log: filters by user, action, item, date

### Page sections: fields per section

Each landing-page section has a fixed set of named fields. Repeating content (services, projects, FAQs, figures) lives in its own list screens.

| Section | Editable fields |
|---|---|
| Header | Menu labels, Enquire button text |
| Hero | Eyebrow, headline, supporting text, two button labels and targets, optional image |
| Proof figures | List of figures (number, label), each linked to an approval record. Hides when empty |
| Services | Eyebrow, title, intro (services come from the Services list) |
| Not sure what you need? | Title, text, button label |
| Featured work | Eyebrow, title, intro (projects come from the Projects list) |
| How we work | Eyebrow, title, 4 stages (title, description), code ownership, security and UK-hours points |
| About | Eyebrow, title, body, optional team members if approved |
| Testimonials | Title (items come from Proof, hide when none approved) |
| FAQs | Title, intro (items come from the FAQs list) |
| Contact | Title, intro, form labels and helper text, "what happens next" text, success and error messages |
| Footer | Link groups, short company blurb (legal and contact details come from site settings) |

### Not editable (stays in code)

- Layout, spacing, colours, typography
- Section order in Phase 1 (use show/hide for optional sections instead)
- Structured data (JSON-LD), security headers, protected legal wording

### Design rules for the admin

- Plain, dense and accessible. WCAG 2.2 AA applies here too: labels, visible focus, announced errors
- Character limits, help text and required marks on every field
- Warn before leaving with unsaved changes
- Clear states for loading, saving, success, error and "someone else changed this" (conflict warning)
- Alt text required on every image
- Respect reduced motion; no decorative animation

---

## 3. Packages

| Need | Package | Why |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | Matches the PRD |
| Styling | Tailwind CSS | Same design tokens as the public site |
| UI components | shadcn/ui (on Base UI) | Accessible by default, code is owned by the project |
| Icons | lucide-react | Pairs with shadcn/ui |
| Forms | React Hook Form | Fast, handles large forms well |
| Validation | Zod + @hookform/resolvers | Named in the PRD; share rules with the backend where possible |
| Data fetching | TanStack Query | Caching, loading and error states, refetch after save |
| Tables | TanStack Table | Sorting, filtering, pagination for list screens |
| Rich text (legal pages, long text only) | Tiptap | Headless, accessible, structured output |
| Toasts | Sonner | Included with shadcn/ui |
| Dates | date-fns | Small, handles UK formatting and time zones |
| File upload | react-dropzone | Drag and drop with type and size checks |
| Drag to reorder | dnd-kit | Ordering services, FAQs and lists, keyboard support |
| Unit and component tests | Vitest + Testing Library | Fast, works well with React |
| End-to-end tests | Playwright | Test the publish flow and role-based screens |
| Accessibility checks | axe-core (jest-axe or Playwright) | Supports target NF-1 |
| Lint and format | ESLint + Prettier | Required by the PRD's CI rules |

### If the backend is FastAPI

Generate a **typed API client from the OpenAPI spec** (for example with `openapi-typescript` or Orval). FastAPI publishes the spec automatically, so the frontend gets types for every endpoint and fewer mismatches with the backend.

### Alternatives considered

- **React Admin / Refine:** fast for tables and forms, but they impose conventions, and the publish workflow and approval records are custom enough to fight them. Fallback if the timeline gets tight.
- **Headless CMS (Payload, Strapi, Directus):** the PRD decided against this for Phase 1 (D-5). Do not reopen unless the team does.

---

## 4. Suggested build order

1. App shell: login, MFA screen, sidebar, role-aware navigation
2. Generic list screen and generic form renderer (built from the field definitions endpoint)
3. Page sections editor, including list-style fields (How we work stages, proof figures)
4. Services, projects, FAQs, media, then proof with approval records
5. Publish workflow UI: status, version history, review and publish buttons
6. Enquiries, users, audit log, legal pages

---

## 5. Pitfalls to avoid

- Start with five field types only (text, long text, image, link/button, list). Add more when needed.
- Do not use rich text everywhere. It is harder to validate and style.
- Do not import public-site components that carry animation or heavy scripts. Share only the design tokens and a few base components.
- Do not build 12 hand-made forms if a generic form renderer works. If the renderer takes longer than hand-building, switch to hand-built forms and keep the generic API.

---

## 6. Status (1 Dec 2026)

> **Superseded (5 Dec 2026).** The list below is the original 1 Dec snapshot. Every screen now reads and writes the live API through server actions, and enquiries, media and the audit log load one cursor page at a time with `next_cursor` and a "Load more" button. `docs/PHASES.MD` holds the current status. Security hardening landed on 8 Dec (`docs/SECURITY_REVIEW.MD`, A-1…A-7).

**Done**

- Package set from section 3 installed: React Hook Form, Zod + `@hookform/resolvers`, TanStack Query, TanStack Table, Tiptap, Sonner, plus Vitest + Testing Library, Playwright, Prettier and `openapi-typescript`.
- Tooling configured: `vitest.config.mts`, `playwright.config.ts`, `.prettierrc` / `.prettierignore`, ESLint ↔ Prettier integration, and npm scripts for typecheck, test, e2e and format.
- shadcn/ui initialised with the `base-nova` style, running on Base UI rather than Radix.
- Responsive shell with a role-aware sidebar (admin and editor see different groups), header breadcrumb, account menu and a dashboard built from sample data.
- Fixture-driven screens for page sections, services, projects, proof, FAQs, legal pages, site settings, media, enquiries, users and the audit log. Each screen has local save and discard, search and filters; nothing calls the API yet.
- Login and BFF auth: Supabase password sign-in, first-time TOTP enrolment, `aal2` verification, `/auth/session`, `/auth/me`, show/hide password, six-digit auto-submit, inline errors, loading states and sign-out. The signed HttpOnly admin cookie carries only `{sub, aal, exp}`; `proxy.ts` protects every dashboard route and refreshes the Supabase token.
- Callback routes: `/auth/confirm` exchanges the code server-side; `/admin/reset-password` handles the recovery code, the new password and the TOTP requirement; `/admin/accept-invite` moves the token into an HttpOnly cookie and validates it with FastAPI before showing the password form. Token routes send `no-store` and `no-referrer`.
- Role-aware access: the sidebar filters on the role from `/auth/me`, and `requireRole` guards the Enquiries, Users and Audit pages. The backend remains the authority; hidden links are not a permission.
- Backend contract read from `Backend/docs/openapi.yaml` and `Backend/docs/api.md`: the BFF owns sign-in, TOTP, invite acceptance, password reset and the HttpOnly session cookie; FastAPI accepts only a Bearer JWT for staff requests (plus the BFF-secret `/auth/audit` event), and admin routes require `aal2` and the role matrix.
- Brand assets: the logo lockup and emblem are derived into `public/brand/`, and the favicon set plus web manifest are installed.
- Design tokens: neutral surfaces with a faint navy undertone, Manrope, and brand navy/green used only for the logo, primary actions and small accents.

**Deliberately skipped for now**

- `date-fns`, `react-dropzone`, `dnd-kit`, `axe-core` — install when the feature that needs them starts.
- Broader test coverage — the auth cookie and API error-copy specs exist; screen and integration specs arrive with the API transport.

**Not started**

- Supabase project verification for the auth flow. The code paths are in place but this checkout has no credentials, so only the local `AUTH_PREVIEW=1` path has been exercised.
- API integration: the server-side transport, TanStack Query provider and generated OpenAPI types are in place, but no screen queries the contract. Draft writes must send `If-Match` or `expected_version_id`, lists use `next_cursor`, and the screens do not yet surface API errors from live requests; the shared loading, empty and error states are ready.
- Publish workflow, approvals, previews, cursor pagination and destructive confirmations. Publishing projects, proof items, legal pages or products needs the approval gates in `Backend/docs/api.md`.
- A products screen: the API has a placeholder-only `products` collection under D-3. Blog and careers are outside the Phase 1 contract.
- Dashboard aggregates: the figures remain fixtures until a dashboard endpoint exists.
