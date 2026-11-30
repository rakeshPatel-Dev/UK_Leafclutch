import type { ContentRecord } from "@/lib/content-state"
import type { FormValues } from "@/lib/types/forms"

/**
 * Sample FAQs shaped like `FaqData`.
 *
 * FAQs have no slug on the wire; the fixture keeps one so the rail can link
 * to a record before the API exists.
 */
export const FAQ_RECORDS: ContentRecord[] = [
  {
    id: "faq-who",
    slug: "who-we-work-with",
    draft_state: "draft",
    draft_version_id: "faq-who-v2",
    published_version_id: "faq-who-v2",
    updatedBy: "Susan",
    updatedAt: "Yesterday",
  },
  {
    id: "faq-timeline",
    slug: "how-long",
    draft_state: "draft",
    draft_version_id: "faq-timeline-v1",
    published_version_id: "faq-timeline-v1",
    updatedBy: "Rakesh",
    updatedAt: "3 days ago",
  },
  {
    id: "faq-pricing",
    slug: "how-pricing-works",
    draft_state: "in_review",
    draft_version_id: "faq-pricing-v2",
    published_version_id: "faq-pricing-v1",
    updatedBy: "Susan",
    updatedAt: "5 hours ago",
  },
  {
    id: "faq-existing",
    slug: "existing-codebase",
    draft_state: "draft",
    draft_version_id: null,
    published_version_id: "faq-existing-v1",
    updatedBy: "Sandesh",
    updatedAt: "Last week",
  },
  {
    id: "faq-remote",
    slug: "remote-work",
    draft_state: "draft",
    draft_version_id: "faq-remote-v1",
    published_version_id: null,
    updatedBy: "Rakesh",
    updatedAt: "2 days ago",
  },
]

export const FAQ_VALUES: Record<string, FormValues> = {
  "faq-who": {
    collection: "faqs",
    question: "Who do you usually work with?",
    answer:
      "Teams with a working product and a backlog they cannot get through. Most of our clients are between ten and two hundred people, with an in-house engineer or two who will own the work after we leave.",
  },
  "faq-timeline": {
    collection: "faqs",
    question: "How long does a project take?",
    answer:
      "An audit takes two to three weeks. A build runs six to twelve weeks depending on scope, and we agree the shape of the first release before anything is booked.",
  },
  "faq-pricing": {
    collection: "faqs",
    question: "How does pricing work?",
    answer:
      "Fixed price for a defined piece of work, or a monthly rate for an embedded team. We quote after a short discovery call, never from a menu.",
  },
  "faq-existing": {
    collection: "faqs",
    question: "Can you work on our existing codebase?",
    answer:
      "Yes. We start with a read-only review so the first change is informed rather than guessed, and we keep the handover notes in your repository.",
  },
  "faq-remote": {
    collection: "faqs",
    question: "Do you work remotely?",
    answer:
      "We work remotely across the UK and Ireland, with a workshop on site at the start of a project when it helps. The rest of the time we are in your tools, not ours.",
  },
}
