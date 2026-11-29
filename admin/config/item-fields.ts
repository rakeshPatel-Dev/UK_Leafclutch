import type { ContentKind } from "@/lib/types/content"
import type { FieldGroup } from "@/lib/types/fields"

export type ItemContentKind = Extract<
  ContentKind,
  "service_group" | "service" | "project" | "proof_figure" | "testimonial" | "client_logo"
>

export const SERVICE_GROUP_FIELDS: readonly FieldGroup[] = [
  {
    title: "Group",
    fields: [
      {
        name: "title",
        label: "Group title",
        control: "text",
        maxLength: 40,
        required: true,
        help: "Renaming the group is one edit and updates every service inside it.",
      },
    ],
  },
]

export const SERVICE_FIELDS: readonly FieldGroup[] = [
  {
    title: "Service",
    fields: [
      {
        name: "group_item_id",
        label: "Service group",
        control: "record-picker",
        itemKind: "service_group",
        required: true,
      },
      {
        name: "title",
        label: "Title",
        control: "text",
        maxLength: 60,
        required: true,
        help: "Unique across all services. The value __other__ is refused.",
      },
      {
        name: "summary",
        label: "Summary",
        control: "textarea",
        maxLength: 160,
        rows: 3,
        required: true,
        help: "One outcome-led sentence.",
      },
      {
        name: "sort_order",
        label: "Order in group",
        control: "number",
        min: 0,
        step: 1,
        help: "Lower numbers appear first.",
      },
    ],
  },
]

export const PROJECT_FIELDS: readonly FieldGroup[] = [
  {
    title: "Story",
    fields: [
      {
        name: "title",
        label: "Project title",
        control: "text",
        maxLength: 60,
        required: true,
      },
      {
        name: "client",
        label: "Client",
        control: "text",
        maxLength: 80,
        help: "Leave empty to withhold the name. Naming a client needs the client_name approval scope.",
      },
      {
        name: "client_need",
        label: "The problem",
        control: "textarea",
        maxLength: 280,
        rows: 3,
        required: true,
        help: "One or two sentences.",
      },
      {
        name: "built",
        label: "What was built",
        control: "textarea",
        maxLength: 280,
        rows: 3,
        required: true,
      },
      {
        name: "result",
        label: "Result",
        control: "textarea",
        maxLength: 280,
        rows: 3,
        help: "Leave empty to withhold the result. Claiming a result needs the result approval scope.",
      },
      {
        name: "technologies",
        label: "Technologies",
        control: "string-list",
        minItems: 0,
        maxItems: 8,
        itemMaxLength: 40,
        itemLabel: "Technology",
        addLabel: "Add technology",
      },
    ],
  },
  {
    title: "Screenshots",
    fields: [
      {
        name: "images",
        label: "Images",
        control: "media-list",
        minItems: 0,
        maxItems: 3,
        mediaRole: "project_image",
        requiresAlt: true,
        help: "Landscape only, rendered at 16:10. A project with images needs the screenshots approval scope.",
      },
    ],
  },
  {
    title: "Order",
    fields: [
      {
        name: "sort_order",
        label: "Order in Featured work",
        control: "number",
        min: 0,
        step: 1,
        help: "Lower numbers appear first.",
      },
    ],
  },
]

export const PROOF_FIGURE_FIELDS: readonly FieldGroup[] = [
  {
    title: "Figure",
    fields: [
      {
        name: "label",
        label: "Label",
        control: "text",
        maxLength: 40,
        required: true,
        help: "What the number counts.",
      },
      {
        name: "value",
        label: "Value",
        control: "text",
        maxLength: 12,
        required: true,
        help: "Stored as a string, not a number.",
      },
      {
        name: "prefix",
        label: "Prefix",
        control: "text",
        maxLength: 4,
        help: "For example a currency mark. Never invent one.",
      },
      {
        name: "suffix",
        label: "Suffix",
        control: "text",
        maxLength: 4,
        help: "For example + or %. Never invent one.",
      },
    ],
  },
]

export const TESTIMONIAL_FIELDS: readonly FieldGroup[] = [
  {
    title: "Quote",
    description: "Only the words the client approved in writing.",
    fields: [
      {
        name: "quote",
        label: "Quote",
        control: "textarea",
        maxLength: 280,
        rows: 3,
        required: true,
      },
      {
        name: "name",
        label: "Name",
        control: "text",
        maxLength: 60,
        help: "Leave empty to withhold the name. Role and company must then also be empty.",
      },
      {
        name: "role",
        label: "Role",
        control: "text",
        maxLength: 80,
      },
      {
        name: "company",
        label: "Company",
        control: "text",
        maxLength: 80,
      },
    ],
  },
]

export const CLIENT_LOGO_FIELDS: readonly FieldGroup[] = [
  {
    title: "Logo",
    fields: [
      {
        name: "client_name",
        label: "Client name",
        control: "text",
        help: "Leave empty to withhold the name. Naming a client needs the client_name approval scope.",
      },
      {
        name: "image_id",
        label: "Logo image",
        control: "media",
        maxItems: 1,
        mediaRole: "client_logo",
        help: "There is no logo slot on the public page until D-9.",
      },
    ],
  },
]

export const ITEM_FIELD_GROUPS: Record<ItemContentKind, readonly FieldGroup[]> = {
  service_group: SERVICE_GROUP_FIELDS,
  service: SERVICE_FIELDS,
  project: PROJECT_FIELDS,
  proof_figure: PROOF_FIGURE_FIELDS,
  testimonial: TESTIMONIAL_FIELDS,
  client_logo: CLIENT_LOGO_FIELDS,
}
