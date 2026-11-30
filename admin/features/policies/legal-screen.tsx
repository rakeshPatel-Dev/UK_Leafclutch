"use client"

import { LEGAL_PAGE_GROUPS } from "@/config/legal-fields"
import { CollectionScreen, type CollectionViewConfig } from "@/features/content/collection-screen"
import { asString } from "@/lib/forms"
import { LEGAL_RECORDS, LEGAL_VALUES } from "@/lib/mock/legal"

const VIEWS: CollectionViewConfig[] = [
  {
    id: "legal",
    label: "Legal pages",
    singular: "legal page",
    records: LEGAL_RECORDS,
    values: LEGAL_VALUES,
    title: (values) => asString(values.title),
    searchText: (values) => `${asString(values.title)} ${asString(values.body)}`,
    description: () => "A fixed legal page, published after two-person approval.",
    groups: () => LEGAL_PAGE_GROUPS,
  },
]

export function LegalScreen() {
  return <CollectionScreen label="Legal pages" views={VIEWS} />
}
