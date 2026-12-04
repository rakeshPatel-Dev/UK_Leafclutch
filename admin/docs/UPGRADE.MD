# Admin UI upgrade — proposal

Status: partly implemented (2 Dec 2026). Scope: `admin/` only. Contract and backend untouched.

Landed: action button variants, `ConfirmDialog`, `RecordCard`, index-first Projects with a `/projects/[id]` editor, the media grid with a sheet inspector, dashboard quick actions, and detail-route matching in the shell. Everything else below is still a proposal.

Effort scale: **S** ≈ half a day, **M** ≈ 1–2 days, **L** ≈ 3–5 days.

---

## 1. Why every screen looks the same

- `features/content/collection-screen.tsx` (905 lines) is the whole UI for **FAQs, services, proof and legal**, and was the UI for projects before it moved to its own index: a 320px rail of records plus one long field form. The only variation is the tab row above it.
- **Enquiries** and **Users** copied the same rail + detail split. **Sections** and **Settings** use a 236px rail.
- The shared component was built to edit one record safely. Browsing a body of work — which is what an admin does most — never got its own surface.
- Colour only appears in state badges. Every button is navy, grey outline or ghost, so a Publish, a Revoke and an Edit look equally important.
- Result: six screens, one silhouette, one temperature. Correct, but flat.

The fix is not thirteen bespoke layouts. It is **one small vocabulary applied per page**, and the index form (table or card grid) chosen by the data.

---

## 2. The pattern to adopt

**Index → Inspector → Editor.**

| Layer | What it is | When |
|---|---|---|
| **Index** | Table or card grid. Dense, searchable, filterable. | Always the default view of a screen. |
| **Inspector** | Right-hand sheet (480–560px) showing one record, its facts and quick actions. The list stays behind it. | Reading a record, previewing evidence, reading an enquiry, quick actions. |
| **Editor** | Full page route. | More than five fields, Markdown, media, or anything with unsaved changes worth protecting. |
| **Dialog** | Centred modal, `max-w-md`. | Yes/no decisions and creates of ≤5 fields. |

One sentence to settle arguments:

> More than five fields or a Markdown body → page. Read or quick action → sheet. Yes/no → dialog. Toggle, reorder, filter → inline, no surface at all.

This is the direct answer to "everything is tab and content": the rail and the always-visible form disappear from list screens. Editing becomes a deliberate step, not the default state.

---

## 3. Colour: one meaning per action

### 3.1 Action map

Extend `components/ui/button.tsx` with two variants (`success`, `warning`), then one map drives every button:

| Action | Variant | Accent | Icon |
|---|---|---|---|
| Create, Save draft, Save changes | `default` | navy | `Plus`, `Save` |
| Submit for review | `warning` | amber | `Send` |
| Approve (staff / legal) | `info` (new) | blue | `BadgeCheck` |
| Publish | `success` | green | `Globe` |
| Unpublish | `warning` | amber | `EyeOff` |
| Restore version | `outline` | neutral | `RotateCcw` |
| Revoke, Delete, Disable | `destructive` | red | `Trash2`, `Ban` |
| Preview, Download, Open | `ghost` | — | `ExternalLink` |

`destructive` is already a soft red tint (`bg-destructive/10`), so danger stays readable without shouting. Do not introduce solid saturated fills.

### 3.2 State map (already in `lib/tone.ts`)

| State | Tone |
|---|---|
| Draft | neutral |
| In review | warning |
| Published | success |
| Unpublished changes | info |
| Expired / needs approval | danger |

### 3.3 Card colour

A card carries **one** state accent, as a 3px inset start border at 60% opacity, plus a tinted icon chip. Never a full colour fill, never two accents. Hover raises the border to `foreground/15` and adds `shadow-sm`.

Why not coloured cards: a grid of six saturated cards is unreadable and makes every state look equally loud. An edge + chip is enough to scan a page in one pass.

### 3.4 Rules

- Colour is never the only signal — always paired with a label or an icon.
- Maximum two tones per card (state edge + approval chip).
- Brand navy stays reserved for primary actions, active nav and selection.
- Red only for irreversible or access-affecting actions.

---

## 4. Which surface, where

| Need | Surface | Why |
|---|---|---|
| Compare many records | **Table** | Sortable columns, aligned facts, one line per record. |
| Browse visual records (projects, proof, media, legal) | **Card grid** | The record *is* the visual; a table hides it. |
| Read one record, keep the list | **Sheet** | Filters, scroll position and selection survive. |
| Edit a long record | **Page** | Room, deep link, unsaved-change safety. |
| Confirm destructive action | **Dialog** | Blocking, explicit, names the consequence. |
| Create ≤5 fields | **Dialog** | Fast, no navigation. |
| Create that needs list context (service in a category) | **Sheet** | Keeps the parent visible behind it. |
| Reorder, toggle, select, filter | **Inline** | No overlay, no lost state. |
| Move to another screen | **Link, same tab** | Never a modal. |

---

## 5. Shared pieces to build once

All composed from what is already installed. No new dependency.

| Piece | Purpose | Notes |
|---|---|---|
| `Button` variants `success`, `warning`, `info` | Action colour | Two lines each in `button.tsx`. |
| `ActionButton` | `action="publish"` → variant + icon + label | One map, used everywhere; prevents drift. |
| `DataTable` | Sort, sticky head, row selection, empty row | Wraps the existing `ui/table`. |
| `RecordCard` | Image or initial block, title, meta, state edge, action slot | Projects, proof, legal, sections. |
| `InspectorSheet` | Title, meta, scroll body, footer actions | Wraps `ui/sheet`; returns focus on close. |
| `ConfirmDialog` | Title, consequence, named confirm button, tone, pending | Replaces four hand-rolled copies. |
| `BulkBar` | "3 selected" + actions + clear | Media, audit. |
| `ExpiryMeter` | Thin days-left bar | Approvals, dashboard. |
| `Timeline` | Dated activity list | Dashboard, enquiry notes. |
| `SectionNav` | Vertical sticky nav with completion/dirty dots | Settings. |

---

## 6. Page by page

### 6.1 Dashboard — `/`
**Now:** four stat tiles, review table, two list panels.
**Landed:** a coloured quick-action strip under the header (review, enquiries, approvals for Admins, media). The stat tiles keep their existing counts.
**Index:** keep the tiles, add a **"Needs a decision"** band of three action cards — review queue, new enquiries, approvals expiring — each with count, tone and one CTA. Tiles become links with a hover lift. Twelve-column layout: stats 4, decision band 8.
**Open:** rows link into the owning screen. No sheet on the dashboard.
**Colour:** review amber, enquiries info, approvals red, published green (already correct).
**Later:** 7-day activity bars from the audit log need a new query. Skip for now.
**Effort:** M.

### 6.2 Page sections — `/sections`
**Now:** 236px rail + one long form.
**Index:** two-column card grid in fixed site order. Each card: section name, headline preview, item count, state edge, "Open" and "View on site". Up/down reorder inline.
**Open:** full-page editor at `/sections/[key]` (the current form).
**Create:** none — fixed keys.
**Dialog:** discard-changes only.
**Colour:** state edge; in-review amber.
**Effort:** M.

### 6.3 Services — `/services`
**Now:** tabs + rail + form.
**Index:** one screen, no tabs. Left: category cards (name, service count, state). Right: services table (name, state, updated, actions). Selecting a category filters the table.
**Open:** service sheet — summary and Edit.
**Create:** service via sheet, category prefilled. Category via dialog (two fields).
**Delete:** dialog that states the blocking rule (a category in use cannot go).
**Colour:** state edge; publish green.
**Effort:** L.

### 6.4 Projects — `/projects`
**Now:** rail + form.
**Landed:** card grid, 2 columns sm / 3 xl. State edge, state chip, approval chip, category and client need, and Edit / Publish / Unpublish on each card. The editor is `/projects/[id]` with the same form and actions but no rail.
**Index:** add a cover thumbnail once a media preview route exists, and open a sheet for the record summary.
**Open:** sheet (560px) with summary, approval block (contact, window, evidence), and **Edit** → page.
**Create / edit:** full page — long form with media and technologies.
**Publish:** green on the card. Unpublish amber + dialog. When no active approval, Publish is replaced by an amber "Needs client approval" chip that links to `/approvals?record=<id>` (prefill the create dialog from the query param — small addition).
**Colour:** state edge + approval chip.
**Effort:** L.

### 6.5 Proof — `/proof`
**Now:** three tab views over the same rail.
**Index:** keep the three tabs (they are genuinely parallel) but each becomes a gallery: figure cards (big number + label), quote cards (quote + attribution), logo tiles (name + mark).
**Open:** sheet with the rendered preview and Edit.
**Create:** dialog picks the kind (three tiles), then the short form in the same dialog.
**Delete:** dialog.
**Colour:** state edge; kind shown by icon (`Hash`, `Quote`, `Building2`).
**Effort:** M.

### 6.6 FAQs — `/faqs`
**Now:** rail + form.
**Index:** table — order handle, question, answer preview, state, updated, actions.
**Open:** sheet with the full answer plus the three-field form and Save (short enough to edit in place).
**Create:** same sheet.
**Delete:** dialog.
**Colour:** published green dot.
**Effort:** S.

### 6.7 Media — `/media`
**Now:** card grid + a 400px inspector that eats the grid.
**Landed:** full-width grid, 2/3/4 columns, filter chips (All, Public, Private, Images, Documents, Missing alt), search, and the inspector as a right-hand sheet. Save, Discard and Delete live in the sheet footer.
**Index:** add selection checkboxes and a bulk bar.
**Open:** inspector sheet — preview, metadata, alt text, visibility, Save.
**Upload:** dialog with drop zone and alt text.
**Delete:** dialog; the bulk bar offers "Delete 3" → one dialog.
**Dependency:** real thumbnails need a signed-read route (`GET /api/admin/media/[id]/preview`) in the BFF. Until then keep icon tiles — do not expose storage keys to the browser.
**Colour:** public green, private neutral, missing alt amber.
**Effort:** M without thumbnails, L with.

### 6.8 Enquiries — `/enquiries`
**Now:** rail + detail pane.
**Index:** table — status dot, name, email, message preview, received, replied. Unread is a navy dot plus medium weight.
**Open:** sheet (560px) — message, contact details, status select, reply compose, notes timeline.
**Create:** none.
**Colour:** new info, in progress warning, closed neutral; unanswered beyond two days gets a red dot.
**Effort:** M.

### 6.9 Client approvals — `/approvals`
**Now:** list rows + create dialog (built).
**Index:** table — record, type, client contact, window (start → expiry), days-left meter, evidence, state, actions.
**Open:** evidence sheet — preview and download.
**Create:** keep the dialog; it is short.
**Revoke:** dialog.
**Colour:** active green, expiring amber (≤30 days), expired/revoked neutral; the meter repeats the same scale.
**Effort:** M.

### 6.10 Legal pages — `/legal`
**Now:** rail + form inside `CollectionScreen`.
**Index:** 2×2 cards. Page name, title, effective date, author, version count, state, primary action.
**Open:** full-page editor.
**History:** sheet. **Approve / Publish:** dialog confirm.
**Warning:** if the signed-in user is the author (`updated_by.id`), show an amber note that a different Admin must approve. The contract exposes no approver field, so do not claim approval state — only the author rule is knowable.
**Colour:** draft neutral, in review amber, published green.
**Effort:** M.

### 6.11 Users — `/users`
**Now:** tabs + rail + form.
**Index:** tabs stay (staff / invites are two real views). Staff table: avatar, name + email, role chip, MFA chip, added, status. Invites table: email, role, invited, expires, Resend, Revoke.
**Open:** user sheet — profile form, security actions, disable switch.
**Create invite:** dialog. **Security actions:** dialog confirm.
**Colour:** admin navy chip, editor neutral; MFA green/amber; disabled red.
**Effort:** L.

### 6.12 Site settings — `/settings`
**Now:** horizontal tabs + one group at a time.
**Index:** keep the tabs but turn them into a vertical sticky section nav with a completion dot per section and a dirty dot when unsaved. One card per group. Sticky save bar: "3 unsaved changes · Save".
**Dialog:** discard only.
**Colour:** dirty amber, complete green.
**Effort:** M.

### 6.13 Audit log — `/audit`
**Now:** table, expandable rows, entity filter.
**Index:** keep the table (it is the right surface). Add actor, action and date filters. Action chips coloured by family: content info, approval warning, auth neutral, user danger.
**Open:** sheet with the formatted `changes` payload and a link to the entity.
**Export CSV:** skip for now.
**Effort:** S.

---

## 7. Order of work

| Phase | Work | Outcome |
|---|---|---|
| **P0** | Button variants, `ActionButton`, `DataTable`, `RecordCard`, `InspectorSheet`, `ConfirmDialog`, `BulkBar`, `ExpiryMeter`, colour map | Vocabulary exists; one page can be rebuilt without new primitives. |
| **P1** | Dashboard, Projects, Media | The most visible screens change first; proves the pattern. |
| **P2** | Services, Proof, FAQs, Enquiries, Approvals, Legal | The six identical rails disappear. |
| **P3** | Users, Settings, Audit, Sections | Polish and the remaining rails. |

Rough total: **9–12 focused days** for one developer.

Migrate **one page per commit**, keep the old rail until the new index is verified in the browser, then delete it. Never run two half-migrated patterns on one screen.

---

## 8. Guardrails

- No new frontend dependency. Everything above composes `ui/table`, `ui/sheet`, `ui/dialog`, `ui/card`, `ui/badge`.
- Admin only. No edits to `Frontend/` or `Backend/`, no contract change.
- Keep: 4xl surfaces, pill controls, Manrope, 14px floor, faint navy undertone, brand colour in details only.
- No native `<select>` — use the existing select component.
- Every sheet and dialog: title, description, Esc closes, focus returns to the trigger.
- Table sorting is a real button with `aria-sort`, not a clickable header cell.
- Server components keep doing the reads; only the index shells are client components.
- Links navigate in the same tab.
- Verify each page at 1440px and 390px, with a real record and an empty state, before calling it done.

---

## 9. Deliberately skipped

- A chart library. No time-series data exists yet; a sparkline built on a new query is not worth it now.
- Drag-and-drop reorder. Up/down buttons do the job without a dependency.
- Bulk publish. Approval rules make it dangerous; revisit after approvals settle.
- Thumbnails before the media preview route exists.
- Any change to the command palette or shell navigation.
