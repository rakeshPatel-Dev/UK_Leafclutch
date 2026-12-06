"use client"

import { FAQ_FIELDS } from "@/config/faq-fields"
import { CollectionScreen, type CollectionViewConfig } from "@/features/content/collection-screen"
import type { LoadedCollection } from "@/lib/api/content"
import { asString } from "@/lib/forms"
import type { ContentRecord } from "@/lib/content-state"

export function FaqsScreen({ faqs }: { faqs: LoadedCollection }) {
  const views: CollectionViewConfig[] = [
    {
      id: "faqs",
      collection: "faqs",
      path: "/faqs",
      label: "FAQs",
      singular: "FAQ",
      records: faqs.records,
      values: faqs.values,
      title: (values) => asString(values.question),
      searchText: (values) => `${asString(values.question)} ${asString(values.answer)}`,
      description: () => "Shown in the FAQ section of the landing page.",
      groups: () => FAQ_FIELDS,
      create: () => {
        const id = crypto.randomUUID()
        const record: ContentRecord = {
          id,
          slug: "",
          draft_state: "draft",
          draft_version_id: null,
          published_version_id: null,
          revision: 0,
          updatedBy: "You",
          updatedAt: "Just now",
        }

        return {
          record,
          values: { collection: "faqs", question: "Untitled FAQ", answer: "Not set" },
        }
      },
    },
  ]

  return <CollectionScreen label="FAQs" views={views} />
}
