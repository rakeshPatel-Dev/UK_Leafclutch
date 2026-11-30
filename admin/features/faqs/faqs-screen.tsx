"use client"

import { CollectionScreen, type CollectionViewConfig } from "@/features/content/collection-screen"
import { FAQ_FIELDS } from "@/config/faq-fields"
import { asString } from "@/lib/forms"
import { FAQ_RECORDS, FAQ_VALUES } from "@/lib/mock/faqs"

const VIEWS: CollectionViewConfig[] = [
  {
    id: "faqs",
    label: "FAQs",
    singular: "FAQ",
    records: FAQ_RECORDS,
    values: FAQ_VALUES,
    title: (values) => asString(values.question),
    searchText: (values) => `${asString(values.question)} ${asString(values.answer)}`,
    description: () => "Shown in the FAQ section of the landing page.",
    groups: () => FAQ_FIELDS,
    create: () => ({
      record: {
        id: crypto.randomUUID(),
        slug: "untitled",
        draft_state: "draft",
        draft_version_id: null,
        published_version_id: null,
        updatedBy: "You",
        updatedAt: "Just now",
      },
      values: { collection: "faqs", question: "", answer: "" },
    }),
  },
]

export function FaqsScreen() {
  return <CollectionScreen label="FAQs" views={VIEWS} />
}
