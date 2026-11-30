import type { SectionItemKind } from "@/lib/types/content"
import { MEDIA_RECORDS } from "@/lib/mock/media"

/**
 * Sample records for the section pickers. Replace with the records API once
 * the backend exposes it; the ids already follow the wire naming.
 */
export type SectionItemRecord = {
  id: string
  title: string
  meta: string
  /** Filter bucket shown in the picker dialog. */
  group?: string
}

export const SECTION_ITEM_RECORDS: Record<SectionItemKind, SectionItemRecord[]> = {
  proof_figure: [
    {
      id: "proof-iso-27001",
      title: "ISO 27001 certified",
      meta: "Certification",
      group: "Certification",
    },
    {
      id: "proof-projects-shipped",
      title: "48 projects shipped",
      meta: "Delivery",
      group: "Delivery",
    },
    { id: "proof-uptime", title: "99.98% uptime", meta: "Operations", group: "Operations" },
    {
      id: "proof-retention",
      title: "92% client retention",
      meta: "Relationships",
      group: "Relationships",
    },
  ],
  service: [
    { id: "svc-product-design", title: "Product design", meta: "Product", group: "Product" },
    { id: "svc-technical-audits", title: "Technical audits", meta: "Product", group: "Product" },
    { id: "svc-web-development", title: "Web development", meta: "Build", group: "Build" },
    { id: "svc-payment-systems", title: "Payment systems", meta: "Build", group: "Build" },
    { id: "svc-platform-support", title: "Platform support", meta: "Run", group: "Run" },
    { id: "svc-team-embedding", title: "Team embedding", meta: "Run", group: "Run" },
  ],
  project: [
    { id: "prj-halcyon-retail", title: "Halcyon Retail", meta: "Retail · 2026", group: "Retail" },
    {
      id: "prj-northwind",
      title: "Northwind Logistics",
      meta: "Logistics · 2025",
      group: "Logistics",
    },
    {
      id: "prj-amber-health",
      title: "Amber Health",
      meta: "Healthcare · 2025",
      group: "Healthcare",
    },
    { id: "prj-field-notes", title: "Field Notes", meta: "Publishing · 2024", group: "Publishing" },
  ],
  testimonial: [
    { id: "tst-northwind", title: "Northwind Logistics", meta: "Operations director" },
    { id: "tst-halcyon", title: "Halcyon Retail", meta: "Founder" },
    { id: "tst-amber-health", title: "Amber Health", meta: "Head of digital" },
  ],
}

export type MediaOption = {
  id: string
  name: string
  dimensions: string
  type: string
}

/** Sample library until the media API exists. */
export const MEDIA_LIBRARY: MediaOption[] = MEDIA_RECORDS.filter(
  (media) => media.visibility === "public",
).map((media) => ({
  id: media.id,
  name: media.original_filename,
  dimensions: media.width && media.height ? `${media.width} × ${media.height}` : "—",
  type: media.mime_type.split("/")[1]?.toUpperCase() ?? "File",
}))

export function findSectionItemRecord(
  kind: SectionItemKind,
  id: string,
): SectionItemRecord | undefined {
  return SECTION_ITEM_RECORDS[kind].find((record) => record.id === id)
}

export function findMediaOption(id: string): MediaOption | undefined {
  return MEDIA_LIBRARY.find((media) => media.id === id)
}
