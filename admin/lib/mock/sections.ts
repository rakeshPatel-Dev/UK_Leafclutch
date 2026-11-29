import type { ContentStatus, SectionKey } from "@/lib/types/content"
import type { FormValues } from "@/lib/types/forms"

export type SectionMeta = {
  status: ContentStatus
  revision: number
  updatedBy: string
  updatedAt: string
}

/** Sample revision state until the sections API exists. */
export const SECTION_META: Record<SectionKey, SectionMeta> = {
  hero: { status: "published", revision: 12, updatedBy: "Susan", updatedAt: "2 hours ago" },
  proof: { status: "published", revision: 8, updatedBy: "Rakesh", updatedAt: "Yesterday" },
  services: { status: "in_review", revision: 5, updatedBy: "Susan", updatedAt: "5 hours ago" },
  "not-sure": { status: "draft", revision: 2, updatedBy: "Susan", updatedAt: "2 days ago" },
  work: { status: "published", revision: 9, updatedBy: "Rakesh", updatedAt: "Yesterday" },
  process: { status: "draft", revision: 3, updatedBy: "Susan", updatedAt: "Yesterday" },
  about: { status: "published", revision: 6, updatedBy: "Sandesh", updatedAt: "3 days ago" },
  testimonials: {
    status: "in_review",
    revision: 4,
    updatedBy: "Rakesh",
    updatedAt: "Yesterday",
  },
  faqs: { status: "published", revision: 11, updatedBy: "Susan", updatedAt: "2 days ago" },
  contact: { status: "published", revision: 10, updatedBy: "Sandesh", updatedAt: "3 days ago" },
}

/**
 * Sample payloads shaped exactly like `SectionPayload` in the OpenAPI file.
 *
 * `section_key` is carried in the form values even though no control edits it,
 * so a saved version can be sent without rebuilding the object. Nothing here
 * is published content.
 */
export const SECTION_VALUES: Record<SectionKey, FormValues> = {
  hero: {
    section_key: "hero",
    headline: "Software that earns its place",
    introduction:
      "We design and build the systems your team relies on every day: calm, fast and built to last.",
    primary_action: { label: "Start a project", href: "#contact" },
    secondary_action: { label: "See our work", href: "#work" },
    media_id: null,
  },
  proof: {
    section_key: "proof_figures",
    heading: "Proof, not promises",
  },
  services: {
    section_key: "services",
    heading: "What we do",
    introduction:
      "Three practices, one team. We stay close from the first sketch to the release that matters.",
  },
  "not-sure": {
    section_key: "not_sure",
    heading: "Not sure what you need?",
    body: "Tell us what is slowing you down. We will help you frame the next step.",
    action: { label: "Talk to us", href: "#contact" },
  },
  work: {
    section_key: "featured_work",
    heading: "Selected work",
    introduction: "A few recent builds, with the problem and the result left in.",
  },
  process: {
    section_key: "how_we_work",
    heading: "How we work",
    introduction: "Four stages, no theatre. You always know what is happening and what comes next.",
    stages: [
      {
        title: "Start with the problem",
        body: "We spend the first week understanding the work, the constraints and what success looks like.",
      },
      {
        title: "Shape the smallest version",
        body: "We agree the thinnest slice that proves the idea, then design it properly.",
      },
      {
        title: "Build in the open",
        body: "Short cycles, working software and a shared view of progress every week.",
      },
      {
        title: "Hand over with confidence",
        body: "Documentation, training and a clean runbook so your team can own it.",
      },
    ],
    code_ownership_note: "You own the code, the infrastructure and the documentation from day one.",
    security_note: "Security is reviewed at each stage, not bolted on before launch.",
    uk_hours_note: "We work UK hours and overlap with your team, wherever it sits.",
  },
  about: {
    section_key: "about",
    heading: "A small team, close to the work",
    body: "Leafclutch is a small product studio working with teams in the UK and beyond. We build software for businesses that need it to work, not just launch.\n\nWe keep the team small on purpose. Fewer handovers, clearer decisions and a direct line to the people doing the work.",
    media_id: null,
  },
  testimonials: {
    section_key: "testimonials",
    heading: "In their words",
    introduction: "A few words from the people we have worked with.",
  },
  faqs: {
    section_key: "faqs",
    heading: "Questions, answered",
    introduction: "The things people ask before the first call.",
  },
  contact: {
    section_key: "contact",
    heading: "Tell us what you are building",
    introduction: "A short note is enough. We will reply within one working day.",
    response_time_text: "We reply within one working day.",
    what_happens_next:
      "Your note goes to the people who would do the work. We will suggest a short call if it looks like a fit.",
    calendar_link: null,
  },
}
