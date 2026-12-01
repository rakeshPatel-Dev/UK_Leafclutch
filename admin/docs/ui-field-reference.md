# UI endpoints and fields

*Leafclutch UK — public and admin endpoints, 27 November 2026*

> Status: reference snapshot, 27 November 2026. `Backend/docs/openapi.yaml` and `Backend/docs/api.md` are authoritative; use this file for the field tables, not for contract decisions.

## Contents

Click an entry to jump to its section.

- 1. Public endpoints
- 1.1 GET /api/v1/public/page?path=/
- 1.1.1 Page shell
- 1.1.2 Hero
- 1.1.3 Proof figures
- 1.1.4 Services
- 1.1.5 Not sure what you need?
- 1.1.6 Featured work
- 1.1.7 How we work
- 1.1.8 About
- 1.1.9 Testimonials
- 1.1.10 FAQs
- 1.1.11 Contact
- 1.1.12 Legal page
- 1.2 GET /api/v1/public/settings
- 1.3 GET /api/v1/public/routes
- 1.4 POST /api/v1/public/enquiries
- 2. Admin endpoints
- 2.1 Auth and me — 5 endpoints
- 2.2 Dashboard — 1 endpoint
- 2.3 Content CRUD and versions — 8 endpoints
- 2.3.1 The typed body by kind
- 2.3.2 Shared item chrome
- 2.3.3 Version history
- 2.4 Publish lifecycle — 6 endpoints
- 2.5 Page read — 1 endpoint
- 2.6 Approvals — 4 endpoints
- 2.7 Media and evidence — 6 endpoints
- 2.8 Enquiries — 7 endpoints
- 2.9 Settings — 1 endpoint
- 2.10 Staff — 5 endpoints
- 2.11 Audit, sign-ins and revalidation — 3 endpoints
- 2.12 Preview — 1 endpoint

## 1. Public endpoints

### 1.1 GET /api/v1/public/page?path=/

| Item | Value |
| --- | --- |
| Method and path | GET /api/v1/public/page?path=/ |
| Auth | service token only; no staff bearer |
| Cache tag | page:<path>; 24-hour maximum age backstop (CONTRACT.md "Revalidation") |
| Response | one page: landing or legal |
| Errors | 404 not_found for no published page at that path |

#### 1.1.1 Page shell

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| type | string | fixed | — | landing. |
| path | string | fixed | — | /; one landing page, never created from the UI (A16). |
| revision | integer | read-only | — | page version number; increments on each page publish. |
| published_at | ISO 8601 | read-only | — | null when there is no live page. |
| seo.title | string | yes at publish | 60 | must be non-empty and unique across live pages (NF-5). |
| seo.description | string | yes at publish | 160 | must be non-empty and unique across live pages (NF-5). |
| seo.og_image | media object or null | no | 0–1 | same shape as images[], host-free /media/... URL. |
| seo.noindex | boolean | no | — | default false (DATABASE.md:490); no editor control is defined (decision 72). |
| sections[] | array | fixed | 10 | render order; no add, remove or reorder. |
| sections[].key | enum | fixed | — | hero, proof, services, not-sure, work, process, about, testimonials, faqs, contact. |
| sections[].type | enum | fixed | — | hero, proof_figures, service_groups, not_sure, featured_work, how_we_work, about, testimonials, faqs, contact. |
| sections[].nav_label | string or null | yes for five | 24 | present on Services, Work, How we work, About, Contact; null on the other five. |
| sections[].data | object | fixed | — | shape by key, in §1.1.2–§1.1.11. |

#### 1.1.2 Hero

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| eyebrow | string or null | no | 48 | optional kicker; null renders nothing (decision 15). |
| heading | string | yes | 70 | the one headline. |
| body | string | no | not stated | one or two lines; the publish gate does not require it. |
| primary_cta.label | string | yes | 30 | label is content. |
| primary_cta.href | string | fixed | — | #contact; read-only (decision 54). |
| secondary_cta.label | string | yes | 30 | label is content. |
| secondary_cta.href | string | fixed | — | #work; read-only (decision 54). |

#### 1.1.3 Proof figures

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| items[] | array | no | 0–4 | array position is render order. |
| items[].label | string | yes | 40 | what the number counts. |
| items[].value | string | yes | 12 | stored as a string, not a number. |
| items[].prefix | string or null | no | 4 | e.g. a currency mark; never invent one. |
| items[].suffix | string or null | no | 4 | e.g. + or %. |

#### 1.1.4 Services

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| heading | string | yes | 70 | section heading. |
| intro | string | no | 200 | one sentence, sits beside the heading. |
| nav_label | string | yes | 24 | header label; also the anchor text. |
| groups[] | array | yes | 3–4 | groups are records. |
| groups[].title | string | yes | 40 | category name; renaming is one edit. |
| groups[].items[] | array | yes | 2–6 | services inside the group. |
| groups[].items[].title | string | yes | 60 | unique across all services; __other__ refused. |
| groups[].items[].summary | string | yes | 160 | outcome-led sentence. |

#### 1.1.5 Not sure what you need?

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| heading | string | yes | 70 | short prompt. |
| body | string | no | not stated | one line. |
| cta.label | string | yes | 30 | label is content. |
| cta.href | string | fixed | — | #contact; read-only (decision 54). |

#### 1.1.6 Featured work

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| heading | string | yes | 70 | section heading. |
| intro | string | no | 200 | one sentence, sits beside the heading. |
| nav_label | string | yes | 24 | header label. |
| items[] | array | yes | 3–6 | published projects; order comes from each project's own order, not this array. |
| items[].id | string | read-only | — | opaque, stable; the admin route key. |
| items[].title | string | yes | 60 | project title. |
| items[].client | string or null | no | 80 | null means withheld, and needs the client_name approval scope to name. |
| items[].client_need | string | yes | 280 | the problem, in one or two sentences. |
| items[].built | string | yes | 280 | what was built. |
| items[].technologies | string[] | no | 0–8 items, 40 each | rendered beside what was built (SV-3). |
| items[].result | string or null | no | 280 | null means withheld; claiming a result needs the result scope. |
| items[].images[] | array | no | 0–3 | screenshots; a project with images needs the screenshots scope. |
| items[].images[].url | string | read-only | — | site-relative /media/<id>.<ext>; never a provider host. |
| items[].images[].alt | string | yes | 120 | written by the uploader. |
| items[].images[].width | integer | read-only | — | intrinsic width, for CLS. |
| items[].images[].height | integer | read-only | — | intrinsic height, for CLS. |

#### 1.1.7 How we work

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| heading | string | yes | 70 | section heading. |
| intro | string | no | 200 | one sentence. |
| nav_label | string | yes | 24 | header label. |
| stages[] | array | yes | exactly 4 | position is the stage number. |
| stages[].title | string | yes | 40 | stage name. |
| stages[].body | string | yes | 160 | one line. |
| assurances[] | array | yes | exactly 3 | — |
| assurances[].title | string | yes | 40 | assurance name. |
| assurances[].body | string | yes | 160 | one line. |

#### 1.1.8 About

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| heading | string | yes | 70 | section heading. |
| body | string[] | yes | 1–4 paragraphs, 600 each | one textarea per paragraph; add and remove within the range. |
| nav_label | string | yes | 24 | header label. |
| image | media object or null | no | 0–1 | null until the identity is settled. |

#### 1.1.9 Testimonials

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| heading | string | yes | 70 | section heading. |
| items[] | array | no | 0–6 | — |
| items[].id | string | read-only | — | opaque, stable. |
| items[].quote | string | yes | 280 | the words the client approved in writing. |
| items[].name | string or null | no | 60 | null withholds the name; then role and company must also be null. |
| items[].role | string or null | no | 80 | null when withheld; otherwise optional. |
| items[].company | string or null | no | 80 | null when withheld; otherwise optional. |

#### 1.1.10 FAQs

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| heading | string | yes | 70 | section heading. |
| items[] | array | no | 5–8 published (warning); drafts do not count | — |
| items[].question | string | yes | 120 | plain text. |
| items[].answer | string | yes | 600 | plain text; no rich text or HTML (decision 12). |

#### 1.1.11 Contact

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| heading | string | yes | 70 | section heading. |
| body | string | no | not stated | one line. |
| nav_label | string | yes | 24 | header label. |
| next_steps[] | array | yes | 1–4 items | the promise the confirmation carries is D-11's (decision 26). |
| next_steps[].title | string | yes | 40 | the promise; matches the database check. |
| next_steps[].body | string | yes | 160 | one line of detail; matches the database check. |
| privacy_note.text | string | yes | 240 | one sentence shown beside the form. |
| privacy_note.link_label | string | yes | 40 | link text; the target is /privacy. |
| form.services | string[] | read-only | — | computed at read time from published service titles, never stored (decision 48). |

#### 1.1.12 Legal page

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| type | string | fixed | — | legal. |
| path | string | fixed | — | /privacy, /cookies, /terms or /accessibility; set at create, no path edit (§2.3.1). |
| revision | integer | read-only | — | legal page version number; increments on each publish. |
| published_at | ISO 8601 | read-only | — | null when there is no live page. |
| seo.title | string | yes at publish | 60 | non-empty and unique across live pages (NF-5). |
| seo.description | string | yes at publish | 160 | non-empty and unique across live pages (NF-5). |
| seo.og_image | media object or null | no | 0–1 | same shape as images[]; host-free /media/... URL. |
| seo.noindex | boolean | no | — | default false (DATABASE.md:490); no editor control is defined (decision 72). |
| title | string | yes at publish | 70 | rendered as the page's h1; the footer uses label from /routes, not this. |
| updated_on | date | read-only | — | the publication instant's date in Europe/London, formatted as a UK date; never the server's session date. |
| effective_on | date | always | — | the draft may hold null, meaning the London publish date; a set date is shown as written and may be in the future. |
| blocks[] | array | yes | at least 1 | add, remove and reorder; limits in §2.3.1. |
| blocks[].kind | enum | yes | — | h2, p, ul, table. |
| blocks[].text | string | yes for h2 and p | h2 60, p 2000 | plain text; no HTML or Markdown. |
| blocks[].items[] | string[] | yes for ul | 1–12 items, 200 each | list items. |
| blocks[].columns[] | string[] | yes for table | count not stated | column labels; the editor owns them. |
| blocks[].rows[][] | string[][] | yes for table | 1–30 rows | one cell per column; cell length not stated. |

### 1.2 GET /api/v1/public/settings

| Item | Value |
| --- | --- |
| Method and path | GET /api/v1/public/settings |
| Auth | service token only |
| Cache tag | settings |
| Response | { revision, data: { … } } |
| Errors | 500 internal_error, 503 service_unavailable; no 404 is defined |

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| revision | integer | read-only | — | settings version number. |
| data.company.legal_name | string | yes at publish | not stated | the parent's exact legal name. |
| data.company.trading_name | string | no | not stated | trading name. |
| data.company.country | string | yes at publish | not stated | the parent's country. |
| data.company.address | string[] | yes at publish | 2–4 lines, 80 each | legal address; rendered on privacy, terms, footer and contact. |
| data.company.uk_establishment | boolean | no | — | true makes the regulation 63 fields required. |
| data.company.home_registry | string or null | when uk_establishment | not stated | regulation 63. |
| data.company.registration_number | string or null | when uk_establishment | not stated | regulation 63. |
| data.company.head_office_location | string or null | when uk_establishment | not stated | regulation 63. |
| data.company.legal_form | string or null | when uk_establishment | not stated | regulation 63. |
| data.company.limited_liability | string or null | when uk_establishment | not stated | regulation 63. |
| data.company.insolvency_information | string or null | when uk_establishment | not stated | regulation 63. |
| data.company.vat_number | string or null | no | not stated | the VAT line renders only when set. |
| data.logo | media object or null | no | 0–1 | header logo; null renders the repository asset. |
| data.nepal_site_url | string or null | no | 200 † | hreflang target; null until confirmed. |
| data.contact.email | string | yes at publish | 254 † | one monitored address for the whole site. |
| data.contact.phone | string or null | no | 32, E.164 | the site's contact line; requires contact.phone_hours. |
| data.contact.phone_hours | string | when contact.phone is set | not stated | the hours the line is answered. |
| data.contact.hours.summary | string | no | 120 | UK opening hours (CONTRACT.md:1117). |
| data.contact.hours.timezone | string | fixed | — | Europe/London; no other value is specified. |
| data.locations[] | array | no | — | contact list; a location appears only when it is real. |
| data.locations[].name | string | yes | 60 | city. |
| data.locations[].address | string[] | yes | 2–4 lines, 80 each | a real address; a city with no country is ambiguous. |
| data.locations[].country | string | yes | not stated | must sit beside the city. |
| data.locations[].phone | string or null | no | 32, E.164 | local contact line; requires phone_hours. |
| data.locations[].phone_hours | string | when locations[].phone is set | not stated | the hours that line is answered; Phase 1 stores no location timezone (decision 71). |
| data.footer_note | string | no | 160 | one line. |
| data.footer_links[] | array | no, seeded with 5 | — | ordered site links; legal links are appended from /routes, not stored here. |
| data.footer_links[].label | string | yes | 40 | link text. |
| data.footer_links[].href | string | yes | 200 | anchor or path. |
| data.seo_defaults.title_suffix | string | no | 40 | appended only when the page title does not already end with it. |
| data.seo_defaults.description | string | no | 160 | fills a page that omits its own. |
| data.seo_defaults.og_image | media object or null | no | 0–1 | fallback social card. |
| data.cta.label | string | yes at publish | 30 | header and footer button label. |
| data.cta.href | string | fixed | — | #contact; read-only (decision 54). |

### 1.3 GET /api/v1/public/routes

| Item | Value |
| --- | --- |
| Method and path | GET /api/v1/public/routes |
| Auth | service token only |
| Cache tag | routes |
| Response | { items: [...] } — every published path with footer and sitemap metadata |
| Errors | 500 internal_error, 503 service_unavailable |

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| items[].path | string | read-only | — | published path, / or /privacy-style. |
| items[].type | enum | read-only | — | landing or legal; Phase 1 has two, a third is a schema change. |
| items[].label | string or null | read-only | 40 | footer link text; null for the landing page. |
| items[].lastmod | date | read-only | — | the publication instant's date in Europe/London. |
| items[].noindex | boolean | read-only | — | the page's flag; the sitemap may omit it while the footer still links it. |

### 1.4 POST /api/v1/public/enquiries

| Item | Value |
| --- | --- |
| Browser call | POST /api/enquiries on the Next origin, same-origin JSON, 16KB cap |
| Next call | POST /api/v1/public/enquiries, service token, server-to-server |
| Cache | none; never cached |
| Success | 201 { "status": "received" } |
| Errors | validation_failed 422, rate_limited 429, verification_failed 400, service_unavailable 503, internal_error 500 (CONTRACT.md:859-886). |

| Field | Type | Required | Limit | Control and notes |
| --- | --- | --- | --- | --- |
| name | string | yes | 1–100 | text; trimmed. |
| email | string | yes | 254 | one address; checked by Pydantic and again by the browser. |
| company | string or null | no | 0–120 | trimmed; null when empty. |
| service | string or null | yes when options exist | one ever-published title or __other__; 60 † | radio chips in one group; the last chip, "Something else", sends __other__ and is not a service row. |
| message | string | yes | 1–2000 | plain text, line breaks kept. |
| website | string | must be empty | 0 | honeypot; hidden from sight and assistive technology. |
| turnstile_token | string | yes | — | Cloudflare Turnstile token; verified once, server-side, after the rate-limit check (CONTRACT.md:836-845, :906-907). |

## 2. Admin endpoints

Page envelope

| Field | Type | Notes |
| --- | --- | --- |
| items | array | the rows for this page |
| page | integer | 1-based |
| per_page | integer | default 20, maximum 100 |
| total | integer | matching rows across all pages |

### 2.1 Auth and me — 5 endpoints

| Method and path | Auth | Request fields | Response fields |
| --- | --- | --- | --- |
| POST /auth/sign-in | signed out | email, password | session tokens for Next, or 403 mfa_required with challenge_id |
| POST /auth/mfa/verify | aal1 | challenge_id, code | session tokens for Next |
| POST /auth/sign-out | any staff | — | 204 |
| POST /auth/password-reset | signed out | email | 202 always |
| GET /me | any staff | — | staff_account: user_id, display_name, email, role, active, mfa_status, last_sign_in_at |

### 2.2 Dashboard — 1 endpoint

| Method and path | Auth | Request fields | Response fields |
| --- | --- | --- | --- |
| GET /dashboard | both roles | — | drafts, in review, new enquiries, expiring approvals, failed revalidation (ADMIN.md:323) |

### 2.3 Content CRUD and versions — 8 endpoints

| Method and path | Auth | Request fields | Response fields |
| --- | --- | --- | --- |
| GET /content | both (legal_page/settings: Admin) | kind, status, q, archived, page, per_page, sort | Page<ItemSummary> |
| POST /content | both (legal_page: Admin) | kind, path, slug (by kind) | item, first draft, ETag |
| GET /content/{item_id} | both (legal_page/settings: Admin) | — | item, version, typed body, children, revision, ETag |
| GET /content/{item_id}/versions | both (legal_page/settings: Admin) | page | Page<VersionSummary> |
| GET /content/{item_id}/versions/{version_id} | both (legal_page/settings: Admin) | — | typed body and children, read-only |
| POST /content/{item_id}/drafts | both (legal_page/settings: Admin) | — | existing open version or a new one, ETag |
| PATCH /content/{item_id}/drafts/{version_id} | both (legal_page/settings: Admin) | If-Match, typed body | version, revision, ETag |
| POST /content/{item_id}/drafts/{version_id}/submit | both (legal_page/settings: Admin) | If-Match | version, status: in_review |

#### 2.3.1 The typed body by kind

Landing page, section, legal page — the common `content_seo` block

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| seo_title † | string | yes at publish | 60 | non-empty and unique across live pages (NF-5); DATABASE.md:488. |
| seo_description † | string | yes at publish | 160 | non-empty and unique (NF-5); DATABASE.md:489. |
| seo_noindex † | boolean | no | — | database default false (DATABASE.md:490); no editor control is defined (decision 72). |
| og_image_id † | uuid or null | no | 0–1 | media row; public name seo.og_image. |

Section — `section_version` plus children

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| heading | string or null | yes for most | 70 | proof has none. |
| eyebrow | string or null | no | 48 | hero only. |
| intro | string or null | no | 200 | services, work, process only. |
| body | string or null | no | not stated | hero, not-sure, contact only. |
| nav_label | string or null | yes for services, work, process, about, contact | 24 | NV-1; null on the other five. |
| primary_label | string or null | hero | 30 | hero only. |
| primary_href | string or null | fixed | — | #contact; not editable (decision 54). |
| secondary_label | string or null | hero | 30 | hero only. |
| secondary_href | string or null | fixed | — | #work; not editable (decision 54). |
| cta_label | string or null | not-sure | 30 | not-sure only. |
| cta_href | string or null | fixed | — | #contact; not editable (decision 54). |
| privacy_text | string or null | contact | 240 | contact only. |
| privacy_link_label | string or null | contact | 40 | contact only. |
| image_id † | uuid or null | no | 0–1 | about only; DATABASE.md:622. |
| paragraphs | section_paragraph rows † | about | 1–4, text 600 | text per row; DATABASE.md:690-700. |
| stages | process_stage rows † | process | exactly 4; title 40, body 160 | DATABASE.md:702-716. |
| assurances | process_assurance rows † | process | exactly 3; title 40, body 160 | DATABASE.md:718-732. |
| next_steps | contact_next_step rows † | contact | 1–4; title 40, body 160 | the same in CONTRACT.md Field limits and DATABASE.md:750-763. |
| faqs | faq_item rows † | faqs | 5–8 published (warning); question 120, answer 600, status published/draft | DATABASE.md:734-748. |
| items | section_version_item rows † | proof, services, work, testimonials | — | item_id, item_kind, sort_order † (DATABASE.md:813-834). |

Service group — `service_group_version`

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| title | string | yes | 40 | category name. |

Service — `service_version`

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| group_item_id | uuid | yes | — | the group it belongs to. |
| title | string | yes | 60 | unique across the set; __other__ refused. |
| summary | string | yes | 160 | outcome-led sentence. |
| sort_order † | integer | no | — | order inside the group; DATABASE.md:883. |

Project — `project_version` plus children

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| title | string | yes | 60 | project title. |
| client | string or null | no | 80 | null withholds the name; naming needs the client_name scope. |
| client_need | string | yes | 280 | the problem, in one or two sentences. |
| built | string | yes | 280 | what was built. |
| result | string or null | no | 280 | claiming a result needs the result scope. |
| sort_order † | integer | no | — | live order in Featured work; DATABASE.md:963. |
| technologies[] | project_technology[] | no | 0–8; name 40 † | name per row; DATABASE.md:983-993. |
| images[] | project_image[] | no | 0–3; media_id †, sort_order † | landscape only, 16:10 at render; DATABASE.md:995-1003. |

Proof figure — `proof_figure_version`

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| label | string | yes | 40 | what the number counts. |
| value | string | yes | 12 | real numbers only. |
| prefix | string or null | no | 4 | never invent one. |
| suffix | string or null | no | 4 | never invent one. |

Testimonial — `testimonial_version`

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| quote | string | yes | 280 | the words the client approved in writing. |
| name | string or null | no | 60 | null withholds the name; then role and company must be null. |
| role | string or null | no | 80 | null when withheld; otherwise optional. |
| company | string or null | no | 80 | null when withheld; otherwise optional. |

Client logo — `client_logo_version`

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| client_name | string or null | no | not stated | null withholds the name; naming needs the client_name scope. |
| image_id † | uuid or null | yes when the mark is shown | 0–1 | site image; DATABASE.md:1128; no logo slot until D-9. |

Legal page — `legal_page_version` plus blocks

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| path | string | yes at create | — | /privacy, /cookies, /terms or /accessibility; the API defines no path edit. |
| label | string | yes | 40 | footer link text; returned by /routes. |
| title | string | yes | 70 | rendered as the page's h1. |
| effective_on | date or null | no | — | null means the London publish date; a set date may be in the future. |
| blocks[] | legal_block[] | yes | at least 1 | add, remove and reorder. |
| blocks[].kind | enum | yes | — | h2, p, ul, table. |
| blocks[].text | string | yes for h2 and p | h2 60, p 2000 | no HTML, no Markdown. |
| blocks[].items[] | string[] | yes for ul | 1–12 items, 200 each | list items. |
| blocks[].columns[] | string[] | yes for table | count not stated | column labels; the cookies sample uses Cookie, Purpose, Duration, and the prose also names provider. |
| blocks[].rows[][] | string[][] | yes for table | 1–30 rows | one cell per column; cell length not stated. |

#### 2.3.2 Shared item chrome

| Field | Type | Notes |
| --- | --- | --- |
| status | enum | draft, in_review, published, unpublished, archived |
| revision | integer | the open version's number, or the published version's when nothing is open |
| updated_by | string | coalesce(updated_by, created_by), or published_by when nothing is open |
| updated_at | ISO 8601 | same derivation as updated_by |
| blockers[] | array | present on 409 publish_blocked, one per gate |
| warnings[] | array | non-blocking; the FAQ 5–8 warning is the known one |

#### 2.3.3 Version history

| Field | Type | Notes |
| --- | --- | --- |
| revision | integer | version number |
| status | enum | draft, in_review, published |
| created_by | string | author |
| created_at | ISO 8601 |  |
| updated_at | ISO 8601 |  |
| published_at | ISO 8601 or null | null until published |

### 2.4 Publish lifecycle — 6 endpoints

| Method and path | Auth | Request fields | Response fields |
| --- | --- | --- | --- |
| POST /content/{item_id}/publish | Admin | If-Match | revision, warnings[], revalidation state |
| POST /pages/{item_id}/publish | Admin | If-Match, {page_version_id, sections[]} | revision, warnings[], blockers[] |
| POST /content/{item_id}/unpublish | Admin | If-Match | item state; pointer removed, draft created or the in-review version kept |
| POST /content/{item_id}/archive | Admin | If-Match, {confirm_title} | item state archived |
| POST /content/{item_id}/restore | Admin | — | item state unpublished, or the open draft that survived |
| POST /content/{item_id}/delete | Admin | If-Match, {confirm_title} | 204 |

### 2.5 Page read — 1 endpoint

| Method and path | Auth | Request fields | Response fields |
| --- | --- | --- | --- |
| GET /pages/{item_id} | both roles | — | sections, each status, pointer and revision (ADMIN.md:338) |

### 2.6 Approvals — 4 endpoints

| Method and path | Auth | Request fields | Response fields |
| --- | --- | --- | --- |
| GET /approvals | Admin | state, subject_kind, page | approvals with current state |
| POST /content/{item_id}/versions/{version_id}/approvals | Admin | body below | approval |
| POST /approvals/{approval_id}/revoke | Admin | {note} | approval, now revoked |
| POST /content/{item_id}/versions/{version_id}/legal-approval | Admin | — | legal approval row |

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| subject_kind | enum | read-only | — | derived from the version: project, proof_figure, testimonial, client_logo. |
| approved_by_name | string | yes | 120 † | the client contact, not the staff member. |
| approved_by_email | string or null | no | not stated | nullable; ADMIN lists it in the body but states no required rule (ADMIN.md:340, 603; DATABASE.md:1526). |
| approved_on | date | yes | not in the future | the date the client approved. |
| expires_on | date or null | no | ≥ approved_on | null means no expiry. |
| scopes[] | enum[] | yes | subject-dependent | project: client_name, result, mark, screenshots; figure: figure; testimonial: quote plus optional client_name; logo: mark plus optional client_name. |
| evidence_media_id | uuid or null | no | evidence bucket | email or document in the private evidence bucket. |
| recorded_by | string | read-only | — | the Admin who recorded it. |
| state | enum | read-only | — | Provisional key and values, inferred from the screen badges (ADMIN.md:179-180): live, awaiting approval, approval missing, expired, revoked. ADMIN names no response key; OpenAPI defines it. |
| note | string | yes on revoke | 500 † | the revocation note, stored as revocation_note; ADMIN names no limit, DATABASE caps it at 500 (DATABASE.md:1548). |

### 2.7 Media and evidence — 6 endpoints

| Method and path | Auth | Request fields | Response fields |
| --- | --- | --- | --- |
| POST /media | both | multipart file + alt | media row, staged |
| GET /media | both | state, role, q, page | Page<MediaRow> with usage |
| GET /media/{media_id} | both | — | media row; url signed for 5 minutes when private (proposed, A12) |
| POST /media/{media_id}/delete | both | — | media row, soft-deleted |
| POST /evidence | Admin | multipart file | media row in evidence |
| GET /evidence/{media_id}/url | Admin | — | {url}, signed for 60 seconds (proposed, A12) |

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| id | uuid | read-only | — | opaque; the route key. |
| alt | string | yes for every site image | 120 | required for every site image; evidence has no alt requirement (DATABASE.md media_alt_required). |
| width | integer | read-only | — | intrinsic width. |
| height | integer | read-only | — | intrinsic height. |
| type | string | read-only | — | MIME type, shown but never on the public wire (decision 53). |
| size_bytes | integer | read-only | ≤ 4MB | shown; never on the public wire. |
| state | enum | read-only | — | staged, public, unused, deleted. |
| role † | enum | no | — | version_media.role (DATABASE.md:4062-4084), values project_image, about_image, og_image, client_logo, site_logo (DATABASE.md:169-175); ADMIN names role as a GET /media filter (ADMIN.md:344), not a row schema. |
| usage † | integer or object[] | read-only | — | reference count in the list, references in the detail; ADMIN says "with usage" but names no key. |
| uploaded_by † | string | read-only | — | the staff member; uploaded_by holds the id (DATABASE.md:270). |
| uploaded_at | ISO 8601 | read-only | — | upload time. |
| url | string | read-only | — | signed while private; public /media/... when promoted. The list thumbnail. |
| deleted_at † | ISO 8601 or null | read-only | — | soft-delete time; the object goes when nothing references it. |

### 2.8 Enquiries — 7 endpoints

| Method and path | Auth | Request fields | Response fields |
| --- | --- | --- | --- |
| GET /enquiries | Admin | status, q, from, to, page | Page<EnquirySummary> |
| GET /enquiries/{enquiry_id} | Admin | — | enquiry, notes[] |
| PATCH /enquiries/{enquiry_id} | Admin | {status} | enquiry |
| POST /enquiries/{enquiry_id}/notes | Admin | {body} | note |
| POST /enquiries/{enquiry_id}/first-reply | Admin | — | enquiry with first_replied_at |
| GET /enquiries/export.csv | Admin | same filters as the list | text/csv |
| DELETE /enquiries/{enquiry_id}?confirm={enquiry_id} | Admin | query confirm | 204 |

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| id | uuid | read-only | — | route key. |
| name | string | read-only | 100 | from the submission. |
| email | string | read-only | 254 | from the submission. |
| company | string or null | read-only | 120 | from the submission. |
| service | string or null | read-only | 60 † | the title snapshot; null when the visitor chose "Something else". |
| message | string | read-only | 2000 | plain text; never emailed in the alert. |
| source_path | string | read-only | 200 | path only, no query string. |
| consent_notice_version | string | read-only | 64 | which landing and privacy revisions the visitor saw. |
| status | enum | yes | — | new, in_progress, closed; moves forward only, no reopening in Phase 1. |
| created_at † | ISO 8601 | read-only | — | received time. |
| first_replied_at | ISO 8601 or null | read-only | — | write-once; set by the first-reply action, not by triage. |
| notes[].body | string | yes on add | 1–4000 | internal only; never in an email. |
| notes[].author_id † | uuid | read-only | — | staff member. |
| notes[].created_at † | ISO 8601 | read-only | — | note time. |

### 2.9 Settings — 1 endpoint

| Method and path | Auth | Request fields | Response fields |
| --- | --- | --- | --- |
| GET /settings | Admin | — | settings item, typed body, revision, ETag |

| Request field | Public name | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- | --- |
| legal_name | company.legal_name | string | yes at publish | not stated | the parent's exact legal name. |
| trading_name | company.trading_name | string or null | no | not stated | trading name. |
| country | company.country | string | yes at publish | not stated | the parent's country. |
| settings_address_line rows † | company.address | rows, line | yes at publish | 2–4 lines, 80 each | legal address. |
| uk_establishment | company.uk_establishment | boolean | no | — | true makes the regulation 63 fields required. |
| home_registry | company.home_registry | string or null | when uk_establishment | not stated | regulation 63. |
| registration_number | company.registration_number | string or null | when uk_establishment | not stated | regulation 63. |
| head_office_location | company.head_office_location | string or null | when uk_establishment | not stated | regulation 63. |
| legal_form | company.legal_form | string or null | when uk_establishment | not stated | regulation 63. |
| limited_liability | company.limited_liability | string or null | when uk_establishment | not stated | regulation 63. |
| insolvency_information | company.insolvency_information | string or null | when uk_establishment | not stated | regulation 63. |
| vat_number | company.vat_number | string or null | no | not stated | the VAT line renders only when set. |
| site_logo_id † | logo | uuid or null | no | 0–1 | header logo. |
| nepal_site_url | nepal_site_url | string or null | no | 200 † | hreflang target; null until confirmed. |
| contact_email | contact.email | string | yes at publish | 254 † | one monitored address. |
| contact_phone | contact.phone | string or null | no | 32, E.164 | requires contact_phone_hours. |
| contact_phone_hours | contact.phone_hours | string or null | when contact_phone is set | not stated | the hours the line is answered. |
| hours_summary | contact.hours.summary | string or null | no | 120 | UK opening hours (CONTRACT.md:1117). |
| hours_timezone | contact.hours.timezone | string | fixed | — | Europe/London; no other value is specified. |
| settings_location rows † | locations[] | rows | no | — | name 60, country not stated, phone 32, phone_hours text; no location timezone (decision 71). |
| settings_location_address_line rows † | locations[].address | rows, line | yes per location | 2–4 lines, 80 each | DATABASE.md:1384-1400. |
| footer_note | footer_note | string or null | no | 160 | one line. |
| settings_footer_link rows † | footer_links[] | rows, label 40, href 200 | no, seeded with 5 | — | ordered site links. |
| seo_title_suffix | seo_defaults.title_suffix | string or null | no | 40 | appended only when the title does not already end with it. |
| seo_description | seo_defaults.description | string or null | no | 160 | fills a page that omits its own. |
| seo_og_image_id † | seo_defaults.og_image | uuid or null | no | 0–1 | fallback social card. |
| cta_label | cta.label | string | yes at publish | 30 | header and footer button label. |
| cta_href | cta.href | string | fixed | — | #contact; read-only (decision 54). |

### 2.10 Staff — 5 endpoints

| Method and path | Auth | Request fields | Response fields |
| --- | --- | --- | --- |
| GET /staff | Admin | role, active, page | Page<StaffAccount> |
| POST /staff/invites | Admin | {email, display_name, role} | staff row, invite state |
| PATCH /staff/{user_id} | Admin | {role, active, display_name} | staff row |
| POST /staff/{user_id}/password-reset | Admin | — | 202 |
| POST /staff/{user_id}/mfa-reset | Admin | — | 202 (A17) |

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| user_id | uuid | read-only | — | route key. |
| display_name | string | yes | 100 † | shown in the list and audit. |
| email | string | yes | not stated | unique; Supabase Auth owns the identity. |
| role | enum | yes | — | admin or editor; no third role. |
| active | boolean | yes | — | deactivation returns 403 account_inactive on the next call. |
| mfa_status | enum | read-only | — | enrolled or none; from staff_account. |
| last_sign_in_at | ISO 8601 or null | read-only | — | from Supabase Auth via staff_account. |

### 2.11 Audit, sign-ins and revalidation — 3 endpoints

| Method and path | Auth | Request fields | Response fields |
| --- | --- | --- | --- |
| GET /audit | Admin | actor, action, entity_kind, entity_id, from, to, page | Page<AuditRow> |
| GET /sign-ins | Admin | staff_id, outcome, from, to, page | Page<SignInRow> |
| GET /revalidation | Admin | status, page | pending, failed and dead rows |

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| actor_id | uuid or null | read-only | — | staff member; null after a staff deletion. |
| action | string | read-only | 80 † | e.g. publish, unpublish, archive, restore, delete, role change, approval. |
| entity_kind | string | read-only | 40 † | what was changed. |
| entity_id | string | read-only | 100 † | which row. |
| version_id | uuid | read-only | — | when the action names a version. |
| page_id | uuid | read-only | — | when a section publish names its page. |
| path | string | read-only | — | for unpublish, archive and delete. |
| revision | integer | read-only | — | for publish. |
| affected_rows | integer | read-only | — | for a retention run or an export count. |
| created_at | ISO 8601 | read-only | — | event time. |
| staff_id | uuid or null | read-only | — | sign-in row; null when the account is unknown. |
| outcome | enum | read-only | — | success or failure. |
| ip_hash | string | read-only | — | hashed address; never the raw address. |
| user_agent_hash | string | read-only | — | hashed user agent. |
| occurred_at | ISO 8601 | read-only | — | sign-in time. |

### 2.12 Preview — 1 endpoint

| Method and path | Auth | Request fields | Response fields |
| --- | --- | --- | --- |
| GET /preview | both (legal_page/settings: Admin) | path | public shape with drafts, preview: true, staged media url |

| Field | Type | Required | Limit | Notes |
| --- | --- | --- | --- | --- |
| path | string | yes | — | / for the landing page, /privacy for a legal page. |
| preview | boolean | read-only | — | always true. |
| sections[] | array | read-only | — | each section's current draft in place of its published version. |
| staged media url | string | read-only | — | short-lived signed URL or staff-only /preview/media/<id>; never a public /media/* path. |

