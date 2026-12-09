# Admin Panel - Test Plan

Status as of 9 December 2026. This document lists the tests the admin panel needs, what each one
proves and why it is worth writing. It is the record for the work; the suites themselves live under
`tests/`.

## Current coverage

Vitest (jsdom) plus Testing Library runs the unit and component suites; Playwright runs the end-to-end
journeys. The test toolchain is installed in full; `e2e/` (Next's `testDir` is `./e2e`) holds no
specs yet.

| Suite | Files | Tests |
| --- | --- | --- |
| `tests/security/` (A-1…A-13 regressions) | 13 | 86 |
| `tests/lib/` (logic and transport) | - | see Tier 1-2 |
| `tests/features/` (component behaviour) | - | see Tier 3 |
| `e2e/` (journeys) | 0 | see Tier 4 |

`npm test` runs everything under `tests/`; `npm run e2e` runs Playwright. Neither is wired into CI
yet — see defect A-15 in `SECURITY_REVIEW.MD`.

## Folder structure

Tests mirror the source tree so the suite for a module sits at the same relative path.

```
tests/
├── setup.ts                    shared Testing Library setup and cleanup
├── stubs/server-only.ts        Vite stub for Next's server-only marker
├── security/                   A-1…A-13 regression suites (existing)
├── lib/                        mirrors lib/
│   ├── api/
│   ├── actions/
│   └── auth/
├── features/                   mirrors features/
└── app/                        mirrors app/ — route handlers
e2e/                            Playwright journeys, beside the config
```

Conventions: `*.test.ts` next to no source file, imports through the `@/` alias, no new dependencies,
`vi.mock` only at a real seam (network, session, clock).

## Tier 1 - pure logic, no mocks

Highest value per line: deterministic, fast and they guard the rules that are easy to get subtly wrong.

| Suite | What it proves | Why it matters |
| --- | --- | --- |
| `tests/lib/content-state.test.ts` | `contentState()` for all four branches, `contentStateLabel`, `CONTENT_STATE_TONES` | Published and unpublished-changes are derived from the version pointers, not stored; a wrong branch mislabels every record |
| `tests/lib/time.test.ts` | `formatDate`/`formatDateTime`/`formatUpdated` fallbacks, `daysLeft`, `addMonths` clamping, `monthsBetween`, `timeOptions` off-grid | Europe/London, DST and month-end are classic silent bugs; approval expiry reads from here |
| `tests/lib/forms.test.ts` | `getFieldValue`/`setFieldValue` dotted paths, `as*` coercions, `cloneValues`, `isSameValues` | Every field name is a path; a wrong write corrupts a nested payload |
| `tests/lib/api/server.test.ts` | `listAllPages` cursor paging, `fetchPage` query building, `authedRequest` bearer header and missing-token failure | Shared by every collection screen |
| `tests/lib/api/content.test.ts` | `toRecord` mapping, `contentValues` draft-then-published fallback, `loadCollection` hydration | Wire-to-domain mapping decides what the editor edits |
| `tests/lib/api/errors.test.ts` | `toApiError` status and payload mapping, `isApiErrorPayload`, `apiErrorActionLabel`, `describeApiError` | Error copy goes straight to staff |
| `tests/lib/api/query-keys.test.ts` | key shapes are stable and filter-sensitive | A wrong key serves stale cache across screens |
| `tests/lib/actions/result.test.ts` | `actionFailure` and `unwrapResult` | Every server action funnels through them |
| `tests/features/approvals/approval-state.test.ts` | `currentApproval` selection, `targetState` | Decides which approvals need a decision |
| `tests/features/projects/category-options.test.ts` | `categoryOptions`, `categoryLabel` | Project category pickers read from here |

## Tier 2 - transport and route handlers, `fetch` mocked

| Suite | What it proves |
| --- | --- |
| `tests/lib/api/http.test.ts` | Missing `API_ORIGIN` fails as `configuration_error`; timeout maps to `request_timeout`; network failure; non-OK response becomes `ApiError` with request id; `204` returns `undefined`; `apiRequestText` exposes content type and disposition |
| `tests/lib/api/*.test.ts` | Resource wrappers build the documented path and query and map the response (media id validation is already covered, so no duplicate) |
| `tests/app/api/auth/*.test.ts` | Happy paths the security suites do not cover: cookie set only at `aal2`, sign-out clears both cookies, enrol returns a factor |
| `tests/app/api/auth/accept-invite.test.ts` | The raw invite token moves into an HttpOnly cookie and never appears in a URL |
| `tests/app/api/admin/enquiries/export.test.ts` | Auth required, filter passthrough, CSV content type and filename disposition |

## Tier 3 - component behaviour, Testing Library

Component tests cover behaviour, not markup. The field registry is the contract, so it is tested
first; screens over ~1000 lines get a smoke test rather than a brittle full render.

| Suite | What it proves |
| --- | --- |
| `tests/features/content/field-renderer.test.tsx` | Every control in the registry renders, an unknown control falls back, required and error states show |
| `tests/features/content/field-group-form.test.tsx` | zod validation, save and discard, the unsaved-change guard |
| `tests/features/content/record-picker-dialog.test.tsx` | Search, group filter pills, single versus multi select, footer count |
| `tests/features/content/*-field.test.tsx` | Working hours, section items and record list add, remove and reorder rows |
| `tests/features/auth/sign-in-screen.test.tsx` | Client validation, error copy, the throttle message |
| `tests/features/auth/mfa-form.test.tsx` | Code validation and failure copy |
| `tests/features/approvals/approval-dialog.test.tsx` | Decision submit; a reason is required on reject |
| `tests/features/content/collection-screen.test.tsx` | Smoke test: tab switch, filter pill and derived state badge |

## Tier 4 - end-to-end journeys, Playwright

One spec per journey, run against a dev server with either Supabase credentials or
`AUTH_PREVIEW=1`. These are the only tests that exercise the real BFF, proxy and FastAPI wiring.

| Spec | Journey |
| --- | --- |
| `e2e/auth.spec.ts` | Sign in, clear MFA, reach the dashboard |
| `e2e/content.spec.ts` | Create a draft, submit for review, publish, see it live |
| `e2e/media.spec.ts` | Upload a valid file and reject an invalid one |
| `e2e/enquiries.spec.ts` | Filter the list, export CSV, receive a download |
| `e2e/session.spec.ts` | Idle expiry redirects to `/login`; logout clears the cookie; an off-site `?next` stays on site |
| `e2e/theme.spec.ts` | Theme toggle persists and dark mode applies the charcoal background |

## Deliberately not tested

- `components/ui/*` - vendored shadcn primitives, not our logic.
- `page.tsx` and `layout.tsx` files that only compose imported screens.
- Styling token values, other than the one end-to-end theme check.
- Mock data fixtures.

An accessibility pass with axe would need a new dependency; it is out of scope until that is agreed.

## Order of work

1. Tier 1, then Tier 2 - roughly 105 cases of real logic with no new dependencies.
2. Tier 3, highest-value components first.
3. Tier 4 once credentials or `AUTH_PREVIEW=1` for the e2e run are settled.
4. Wire `npm test` into CI when A-15 is addressed.
