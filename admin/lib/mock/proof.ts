import type { ContentRecord } from "@/lib/content-state"
import type { FormValues } from "@/lib/types/forms"

/** Sample proof items shaped like `ProofItemData`. */
export const PROOF_RECORDS: ContentRecord[] = [
  {
    id: "proof-iso",
    slug: "iso-27001",
    kind: "figure",
    draft_state: "draft",
    draft_version_id: "proof-iso-v2",
    published_version_id: "proof-iso-v2",
    updatedBy: "Susan",
    updatedAt: "Yesterday",
  },
  {
    id: "proof-shipped",
    slug: "projects-shipped",
    kind: "figure",
    draft_state: "draft",
    draft_version_id: "proof-shipped-v3",
    published_version_id: "proof-shipped-v3",
    updatedBy: "Rakesh",
    updatedAt: "4 days ago",
  },
  {
    id: "proof-uptime",
    slug: "uptime",
    kind: "figure",
    draft_state: "in_review",
    draft_version_id: "proof-uptime-v2",
    published_version_id: "proof-uptime-v1",
    updatedBy: "Sandesh",
    updatedAt: "6 hours ago",
  },
  {
    id: "proof-tst-northwind",
    slug: "northwind-testimonial",
    kind: "testimonial",
    draft_state: "draft",
    draft_version_id: "proof-tst-northwind-v1",
    published_version_id: "proof-tst-northwind-v1",
    updatedBy: "Susan",
    updatedAt: "2 days ago",
  },
  {
    id: "proof-tst-halcyon",
    slug: "halcyon-testimonial",
    kind: "testimonial",
    draft_state: "draft",
    draft_version_id: null,
    published_version_id: "proof-tst-halcyon-v2",
    updatedBy: "Rakesh",
    updatedAt: "Last week",
  },
  {
    id: "proof-logo-northwind",
    slug: "northwind-logo",
    kind: "logo",
    draft_state: "draft",
    draft_version_id: "proof-logo-northwind-v1",
    published_version_id: "proof-logo-northwind-v1",
    updatedBy: "Susan",
    updatedAt: "3 days ago",
  },
  {
    id: "proof-logo-halcyon",
    slug: "halcyon-logo",
    kind: "logo",
    draft_state: "draft",
    draft_version_id: "proof-logo-halcyon-v1",
    published_version_id: null,
    updatedBy: "Sandesh",
    updatedAt: "Yesterday",
  },
]

export const PROOF_VALUES: Record<string, FormValues> = {
  "proof-iso": {
    collection: "proof-items",
    media_id: null,
    payload: {
      kind: "figure",
      value: "ISO 27001",
      label: "Certified",
      context: "Information security management, audited annually.",
    },
  },
  "proof-shipped": {
    collection: "proof-items",
    media_id: null,
    payload: {
      kind: "figure",
      value: "48",
      label: "Projects shipped",
      context: "Since 2019, across the UK and Ireland.",
    },
  },
  "proof-uptime": {
    collection: "proof-items",
    media_id: null,
    payload: {
      kind: "figure",
      value: "99.98%",
      label: "Uptime",
      context: "Across the systems we operate.",
    },
  },
  "proof-tst-northwind": {
    collection: "proof-items",
    media_id: null,
    payload: {
      kind: "testimonial",
      quote:
        "They spent the first week watching how we actually worked. The board they built fits the job, not a diagram of it.",
      attribution_name: "Priya Raman",
      attribution_role: "Operations director",
      attribution_organisation: "Northwind Logistics",
    },
  },
  "proof-tst-halcyon": {
    collection: "proof-items",
    media_id: null,
    payload: {
      kind: "testimonial",
      quote: "We stopped needing a developer for every seasonal change. That was the whole point.",
      attribution_name: "Tom Okafor",
      attribution_role: "Founder",
      attribution_organisation: "Halcyon Retail",
    },
  },
  "proof-logo-northwind": {
    collection: "proof-items",
    media_id: "media-workshop",
    payload: {
      kind: "logo",
      organisation_name: "Northwind Logistics",
      website_url: "https://example.com/northwind",
    },
  },
  "proof-logo-halcyon": {
    collection: "proof-items",
    media_id: "media-studio",
    payload: {
      kind: "logo",
      organisation_name: "Halcyon Retail",
      website_url: null,
    },
  },
}
