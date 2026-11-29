import type { FieldGroup, TextField } from "@/lib/types/fields"

export const headingField: TextField = {
  name: "heading",
  label: "Heading",
  control: "text",
  maxLength: 70,
  required: true,
}

export const introField: TextField = {
  name: "intro",
  label: "Intro",
  control: "textarea",
  maxLength: 200,
  rows: 2,
  help: "One sentence, shown beside the heading.",
}

export const navLabelField: TextField = {
  name: "nav_label",
  label: "Navigation label",
  control: "text",
  maxLength: 24,
  required: true,
  help: "The header link and anchor text.",
}

/**
 * The common content_seo block on landing pages, sections and legal pages.
 * seo_noindex has no editor control in Phase 1 (decision 72), so it is shown
 * read-only rather than hidden.
 */
export const CONTENT_SEO_GROUP: FieldGroup = {
  title: "Search and social",
  description:
    "Titles and descriptions must be unique across live pages. The social image falls back to the site default.",
  fields: [
    {
      name: "seo_title",
      label: "SEO title",
      control: "text",
      maxLength: 60,
      requiredAtPublish: true,
      help: "Shown in search results. Must be non-empty and unique across live pages.",
    },
    {
      name: "seo_description",
      label: "SEO description",
      control: "textarea",
      maxLength: 160,
      rows: 3,
      requiredAtPublish: true,
      help: "Shown under the title in search results. Must be unique across live pages.",
    },
    {
      name: "og_image_id",
      label: "Social image",
      control: "media",
      maxItems: 1,
      mediaRole: "og_image",
      help: "Used when the page is shared. Leave empty to use the site default.",
    },
    {
      name: "seo_noindex",
      label: "Hide from search engines",
      control: "switch",
      readOnly: true,
      help: "No editor control is defined in Phase 1 (decision 72).",
    },
  ],
}
