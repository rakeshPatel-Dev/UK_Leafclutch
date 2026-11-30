"use client"

import { PROOF_GROUPS } from "@/config/proof-fields"
import { CollectionScreen, type CollectionViewConfig } from "@/features/content/collection-screen"
import { asString, asFormValues } from "@/lib/forms"
import { PROOF_RECORDS, PROOF_VALUES } from "@/lib/mock/proof"
import type { ContentRecord } from "@/lib/content-state"
import type { FormValues } from "@/lib/types/forms"

function payload(values: FormValues | undefined): FormValues {
  return asFormValues(values?.payload)
}

function byKind(kind: "figure" | "testimonial" | "logo"): ContentRecord[] {
  return PROOF_RECORDS.filter((record) => record.kind === kind)
}

function newRecord(kind: "figure" | "testimonial" | "logo"): ContentRecord {
  return {
    id: crypto.randomUUID(),
    slug: "untitled",
    kind,
    draft_state: "draft",
    draft_version_id: null,
    published_version_id: null,
    updatedBy: "You",
    updatedAt: "Just now",
  }
}

const FIGURE_VIEW: CollectionViewConfig = {
  id: "figures",
  label: "Figures",
  singular: "figure",
  records: byKind("figure"),
  values: PROOF_VALUES,
  title: (values) => asString(payload(values).label),
  searchText: (values) =>
    `${asString(payload(values).value)} ${asString(payload(values).label)} ${asString(payload(values).context)}`,
  description: (id, snapshot) => {
    const data = payload(snapshot.values.figures?.[id])
    return asString(data.context) || "A figure in the proof strip."
  },
  groups: () => PROOF_GROUPS.figure,
  meta: (id, snapshot) => asString(payload(snapshot.values.figures?.[id]).value),
  create: () => ({
    record: newRecord("figure"),
    values: {
      collection: "proof-items",
      media_id: null,
      payload: { kind: "figure", value: "", label: "", context: "" },
    },
  }),
}

const TESTIMONIAL_VIEW: CollectionViewConfig = {
  id: "testimonials",
  label: "Testimonials",
  singular: "testimonial",
  records: byKind("testimonial"),
  values: PROOF_VALUES,
  title: (values) => asString(payload(values).attribution_name),
  searchText: (values) =>
    `${asString(payload(values).quote)} ${asString(payload(values).attribution_name)} ${asString(payload(values).attribution_organisation)}`,
  description: (id, snapshot) => {
    const data = payload(snapshot.values.testimonials?.[id])
    const role = asString(data.attribution_role)
    const organisation = asString(data.attribution_organisation)
    return [role, organisation].filter(Boolean).join(" · ") || "A client testimonial."
  },
  groups: () => PROOF_GROUPS.testimonial,
  meta: (id, snapshot) =>
    asString(payload(snapshot.values.testimonials?.[id]).attribution_organisation),
  create: () => ({
    record: newRecord("testimonial"),
    values: {
      collection: "proof-items",
      media_id: null,
      payload: {
        kind: "testimonial",
        quote: "",
        attribution_name: "",
        attribution_role: "",
        attribution_organisation: "",
      },
    },
  }),
}

const LOGO_VIEW: CollectionViewConfig = {
  id: "logos",
  label: "Logos",
  singular: "logo",
  records: byKind("logo"),
  values: PROOF_VALUES,
  title: (values) => asString(payload(values).organisation_name),
  description: () => "A client logo shown in the proof strip.",
  groups: () => PROOF_GROUPS.logo,
  meta: (id, snapshot) => {
    const media = snapshot.values.logos?.[id]?.media_id
    return asString(media) ? "Logo set" : "No logo image"
  },
  create: () => ({
    record: newRecord("logo"),
    values: {
      collection: "proof-items",
      media_id: null,
      payload: { kind: "logo", organisation_name: "", website_url: null },
    },
  }),
}

const VIEWS = [FIGURE_VIEW, TESTIMONIAL_VIEW, LOGO_VIEW]

export function ProofScreen() {
  return <CollectionScreen label="Proof views" views={VIEWS} />
}
