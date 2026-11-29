import type { FieldGroup } from "@/lib/types/fields"

import { CONTENT_SEO_GROUP } from "./shared-fields"

const pageGroup: FieldGroup = {
  title: "Page",
  description: "The path is set at create. The API defines no path edit.",
  fields: [
    {
      name: "path",
      label: "Path",
      control: "text",
      readOnly: true,
      help: "One of /privacy, /cookies, /terms or /accessibility.",
    },
    {
      name: "label",
      label: "Footer link text",
      control: "text",
      maxLength: 40,
      required: true,
      help: "The footer and sitemap use this label, not the page title.",
    },
    {
      name: "title",
      label: "Page title",
      control: "text",
      maxLength: 70,
      requiredAtPublish: true,
      help: "Rendered as the page's h1.",
    },
    {
      name: "effective_on",
      label: "Effective date",
      control: "date",
      help: "Leave empty to use the London publish date. A set date may be in the future.",
    },
  ],
}

const blocksGroup: FieldGroup = {
  title: "Content",
  description: "At least one block. Add, remove and reorder.",
  fields: [
    {
      name: "blocks",
      label: "Blocks",
      control: "block-list",
      minItems: 1,
      blockKinds: ["h2", "p", "ul", "table"],
      help: "Plain text only. No HTML or Markdown.",
    },
  ],
}

export const LEGAL_PAGE_GROUPS: readonly FieldGroup[] = [pageGroup, blocksGroup, CONTENT_SEO_GROUP]

export const LANDING_PAGE_GROUPS: readonly FieldGroup[] = [CONTENT_SEO_GROUP]
