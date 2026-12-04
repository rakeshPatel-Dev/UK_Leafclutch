import type { FieldGroup } from "@/lib/types/fields"

const figureGroups: readonly FieldGroup[] = [
  {
    title: "Figure",
    description: "A number with a short label, shown in the proof strip.",
    fields: [
      { name: "payload.value", label: "Value", control: "text", required: true, maxLength: 12 },
      { name: "payload.label", label: "Label", control: "text", required: true, maxLength: 60 },
      {
        name: "payload.context",
        label: "Context",
        control: "textarea",
        rows: 2,
        help: "Optional. Where the number comes from.",
      },
    ],
  },
]

const testimonialGroups: readonly FieldGroup[] = [
  {
    title: "Testimonial",
    fields: [
      { name: "payload.quote", label: "Quote", control: "textarea", rows: 5, required: true },
      {
        name: "payload.attribution_name",
        label: "Name",
        control: "text",
        required: true,
        maxLength: 80,
      },
      {
        name: "payload.attribution_role",
        label: "Role",
        control: "text",
        maxLength: 80,
      },
      {
        name: "payload.attribution_organisation",
        label: "Organisation",
        control: "text",
        maxLength: 80,
      },
    ],
  },
]

const logoGroups: readonly FieldGroup[] = [
  {
    title: "Client logo",
    fields: [
      {
        name: "payload.organisation_name",
        label: "Organisation",
        control: "text",
        required: true,
        maxLength: 80,
      },
      {
        name: "payload.website_url",
        label: "Website",
        control: "url",
        placeholder: "https://",
      },
      {
        name: "media_id",
        label: "Logo image",
        control: "media",
        maxItems: 1,
        help: "Public media only. Private evidence never appears here.",
      },
    ],
  },
]

const approvalGroup: FieldGroup = {
  title: "Publishing",
  fields: [
    {
      name: "approval_note",
      label: "Client approval",
      control: "note",
      text: "Publishing needs an active, unexpired approval recorded against this exact version. Manage approvals before publishing or after the client changes their decision.",
      link: { href: "/approvals", label: "Manage approvals" },
    },
  ],
}

export const PROOF_GROUPS = {
  figure: [...figureGroups, approvalGroup],
  testimonial: [...testimonialGroups, approvalGroup],
  logo: [...logoGroups, approvalGroup],
} as const
