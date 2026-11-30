import type { ContentRecord } from "@/lib/content-state"
import type { FormValues } from "@/lib/types/forms"

/** Sample projects shaped like `ProjectData`. */
export const PROJECT_RECORDS: ContentRecord[] = [
  {
    id: "prj-halcyon-retail",
    slug: "halcyon-retail",
    draft_state: "draft",
    draft_version_id: "prj-halcyon-retail-v3",
    published_version_id: "prj-halcyon-retail-v3",
    updatedBy: "Rakesh",
    updatedAt: "Yesterday",
  },
  {
    id: "prj-northwind",
    slug: "northwind-logistics",
    draft_state: "in_review",
    draft_version_id: "prj-northwind-v2",
    published_version_id: null,
    updatedBy: "Susan",
    updatedAt: "4 hours ago",
  },
  {
    id: "prj-amber-health",
    slug: "amber-health",
    draft_state: "draft",
    draft_version_id: "prj-amber-health-v4",
    published_version_id: "prj-amber-health-v3",
    updatedBy: "Sandesh",
    updatedAt: "2 days ago",
  },
  {
    id: "prj-field-notes",
    slug: "field-notes",
    draft_state: "draft",
    draft_version_id: null,
    published_version_id: "prj-field-notes-v1",
    updatedBy: "Rakesh",
    updatedAt: "Last week",
  },
]

export const PROJECT_VALUES: Record<string, FormValues> = {
  "prj-halcyon-retail": {
    collection: "projects",
    title: "Halcyon Retail",
    client_need:
      "A twelve-year-old storefront could not keep up with seasonal traffic, and every content change needed a developer.",
    work_done:
      "Rebuilt the storefront on a content model the merchandising team owns, moved checkout to a hosted provider and kept the existing catalogue and order history.",
    result: "Page weight fell by 60% and the team ships seasonal campaigns without a release.",
    technologies: ["Next.js", "PostgreSQL", "Stripe"],
    service_category_id: "cat-build",
    media: [
      { media_id: "media-studio", role: "cover" },
      { media_id: "media-workshop", role: "screenshot" },
    ],
  },
  "prj-northwind": {
    collection: "projects",
    title: "Northwind Logistics",
    client_need:
      "Dispatchers ran the day from three spreadsheets and a whiteboard, with no shared view of a delayed consignment.",
    work_done:
      "Designed a single dispatch board around the morning routine, then built the API and the audit trail behind it.",
    result: null,
    technologies: ["React", "FastAPI", "PostgreSQL"],
    service_category_id: "cat-product",
    media: [{ media_id: "media-workshop", role: "cover" }],
  },
  "prj-amber-health": {
    collection: "projects",
    title: "Amber Health",
    client_need: "A patient-facing booking flow lost a third of its users at the appointment step.",
    work_done:
      "Rewrote the flow with the clinical team, tested it with patients and instrumented every step so the next change is measured.",
    result: "Completed bookings rose by 28% in the first month.",
    technologies: ["TypeScript", "Next.js", "Playwright"],
    service_category_id: "cat-product",
    media: [{ media_id: "media-studio", role: "cover" }],
  },
  "prj-field-notes": {
    collection: "projects",
    title: "Field Notes",
    client_need: "An independent publisher needed a reading experience that worked offline.",
    work_done:
      "Built a static archive with offline reading, a typographic system and an editor for the weekly issue.",
    result: "The archive has been live for two years with no maintenance release.",
    technologies: ["Astro", "SQLite"],
    service_category_id: "cat-build",
    media: [{ media_id: "media-og-default", role: "cover" }],
  },
}
