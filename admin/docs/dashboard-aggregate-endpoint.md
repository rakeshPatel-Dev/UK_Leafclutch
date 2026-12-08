# Dashboard aggregate endpoint

**Status:** proposal — not implemented. The admin dashboard currently composes
this data from whole-list reads; this document is the contract for replacing
them with one call.

## Why

The dashboard needs a summary of the whole CMS. Today it makes, on an Admin
load:

- 7 × `GET /admin/content/{collection}` (reviewed collections), plus one
  `GET /admin/content/{collection}/{id}` per non-published record;
- 2 × the same collection reads again for approval targets, plus detail reads;
- `GET /admin/enquiries` plus one detail read per enquiry;
- `GET /admin/approvals?status=active`;
- `GET /admin/audit` (the whole retention window);
- `GET /admin/media`;
- `GET /admin/users` and `GET /admin/users/invites?status=pending`.

That is dozens of round-trips and an N+1 on content and enquiries. It grows with
the site. A single aggregate endpoint makes the dashboard one bounded call.

## Endpoint

```
GET /admin/dashboard?window_days=30
Authorization: Bearer <staff JWT>
```

- `window_days` — integer, 1–365, default `30`. Applies to `activity` and any
  future trend blocks.
- Auth: the same staff Bearer JWT as every `/admin/*` route. Role comes from
  `GET /auth/me`; the backend decides what an Editor may see (below).
- Errors: `401` unauthenticated, `403` wrong role, `503` dependency down —
  reuse the existing error envelope.

## Response

```json
{
  "generated_at": "2026-12-06T13:00:00Z",
  "window_days": 30,
  "content": {
    "pipeline": {
      "draft": 19,
      "in_review": 3,
      "published": 12,
      "unpublished_changes": 2,
      "total": 36
    },
    "by_section": [
      {
        "id": "sections",
        "label": "Page sections",
        "href": "/sections",
        "total": 8,
        "to_review": 2
      }
    ],
    "review_queue": {
      "total": 22,
      "items": [
        {
          "id": "0f0e…",
          "title": "About",
          "collection": "page-sections",
          "href": "/sections",
          "status": "draft",
          "section": "Page section",
          "owner": "Jane Doe",
          "updated_at": "2026-12-02T09:17:40Z"
        }
      ]
    }
  },
  "approvals": {
    "active": 3,
    "next_expiry": "2026-12-12",
    "expiring": [
      {
        "id": "9a1c…",
        "record_title": "Acme rebrand",
        "record_kind": "Project approval",
        "href": "/projects/9a1c…",
        "expires_on": "2026-12-12",
        "days_left": 6
      }
    ]
  },
  "enquiries": {
    "total": 10,
    "new": 4,
    "in_progress": 2,
    "closed": 4,
    "oldest_unanswered_days": 9
  },
  "media": { "total": 14, "private": 5 },
  "staff": {
    "active": 4,
    "mfa_enrolled": 3,
    "pending_invites": [
      {
        "id": "b2d4…",
        "name": "Sam Reed",
        "email": "sam@example.com",
        "role": "Editor",
        "expires_at": "2026-12-09T12:00:00Z"
      }
    ]
  },
  "activity": {
    "publishes": 12,
    "edits": 31,
    "contributors": 3,
    "last_change_at": "2026-12-06T12:58:00Z"
  },
  "recent_activity": [
    {
      "id": "c7e8…",
      "summary": "Published About",
      "actor": "Jane Doe",
      "created_at": "2026-12-06T12:58:00Z"
    }
  ]
}
```

### Field semantics

**`content.pipeline`** — one row per content record across the reviewed
collections (`page-sections`, `services`, `service-categories`, `projects`,
`proof-items`, `faqs`, `legal-pages`), bucketed with the existing derived-state
rule:

- no `published_version_id` → `draft` or `in_review` (from `draft_state`);
- `draft_version_id !== published_version_id` → `unpublished_changes`;
- otherwise → `published`.

`total` is the sum. Products and `site-settings` are excluded.

**`content.by_section`** — the six screens staff recognise. `services` and
`service-categories` merge into one row. `to_review` counts non-published
records in that group. `href` is the admin index route.

**`content.review_queue`** — every non-published record, newest first, capped at
50. `title` is resolved server-side with the same rules as the admin app (service
name, proof kind, FAQ question, page-section title, project title, legal title).
`updated_at` is ISO-8601 so the client formats relative time.

**`approvals`** — `active` is the count of live approvals. `next_expiry` is the
earliest `expires_on` among active approvals, or `null`. `expiring` is the active
approvals expiring within 14 days, ascending by `days_left`. `record_kind` is
`Project approval`, `Proof approval` or `Client approval`. `days_left` is
computed with the Europe/London civil-date rule already used by the approvals
API.

**`enquiries`** (Admin only) — counts by status; `oldest_unanswered_days` is
`floor(now - min(created_at))` over `status = "New"`, or `null`. Never include
message or note bodies.

**`media`** — live media count and how many are `private`. Soft-deleted rows are
excluded.

**`staff`** (Admin only) — `active` is non-disabled users; `mfa_enrolled` is
active users with `mfa_enrolled_at`; `pending_invites` mirrors
`GET /admin/users/invites?status=pending`.

**`activity`** (Admin only) — from `audit_log` within `window_days`:
`publishes` = `content.publish`, `edits` = `content.draft`,
`contributors` = distinct actors on any `content.*` action, `last_change_at` =
latest entry.

**`recent_activity`** (Admin only) — latest 5 audit entries, metadata only
(`summary`, `actor`, `created_at`); never message contents.

## Role scoping

| Block | Admin | Editor |
|---|---|---|
| `content` | yes | yes |
| `approvals` | yes | yes |
| `media` | yes | yes |
| `enquiries` | yes | **omit / null** |
| `staff` | yes | **omit / null** |
| `activity` | yes | **omit / null** |
| `recent_activity` | yes | **omit / null** |

The backend is the authority: an Editor request must not return the admin-only
blocks even if the client asks. The admin UI already hides those tiles for
Editors, but that is convenience, not security.

## Performance

- One aggregate query per block, or one CTE batch; no per-record detail reads.
  Titles come from the latest version payload in the same query.
- Target: p95 under 250 ms on the current data set.
- Suggested indexes: content version pointers by collection, `approvals.expires_on`
  where `revoked_at is null`, `enquiries.status`/`created_at`, `audit_log.created_at`
  and `audit_log.action`.
- Optional: `Cache-Control: private, max-age=30` is acceptable; `generated_at`
  tells the client how fresh the figures are. Do not cache across roles.

## OpenAPI fragment

```yaml
/admin/dashboard:
  get:
    summary: Dashboard summary
    operationId: getAdminDashboard
    tags: [admin]
    parameters:
      - name: window_days
        in: query
        required: false
        schema: { type: integer, minimum: 1, maximum: 365, default: 30 }
    responses:
      "200":
        description: Dashboard summary
        content:
          application/json:
            schema: { $ref: "#/components/schemas/DashboardSummary" }
      "401": { $ref: "#/components/responses/Unauthorized" }
      "403": { $ref: "#/components/responses/Forbidden" }
```

Add `DashboardSummary` (and its nested objects) to `components/schemas`,
mirroring the JSON above. Keep field names snake_case to match the rest of the
contract; the admin app maps them to camelCase in `lib/api/dashboard.ts`.

## Acceptance criteria

- An Admin load returns every block; an Editor load returns only `content`,
  `approvals` and `media`.
- `pipeline` counts equal the current list-endpoint derivation on the same data.
- `review_queue.items` titles match the admin app's `titleFor` rules.
- `oldest_unanswered_days` and `days_left` use the same civil-date rules as the
  existing enquiries and approvals endpoints.
- No enquiry message/note contents, no raw email addresses except staff invites,
  no storage keys or signed URLs.
- The admin `loadDashboard` can switch to one
  `authedRequest<DashboardSummary>("/admin/dashboard")` call with no UI changes
  beyond field mapping.
