import type { FieldGroup } from "@/lib/types/fields"

export const USER_FIELDS: readonly FieldGroup[] = [
  {
    title: "Account",
    description: "Role and access for this member of staff.",
    fields: [
      {
        name: "role",
        label: "Role",
        control: "select",
        required: true,
        options: [
          { value: "Admin", label: "Admin" },
          { value: "Editor", label: "Editor" },
        ],
        help: "Admins can publish, approve, manage users and read the audit log. Editors can edit drafts and submit them for review.",
      },
      {
        name: "disabled",
        label: "Account disabled",
        control: "switch",
        help: "Disabling bans sign-in and revokes every session. The last remaining admin cannot be disabled.",
      },
    ],
  },
  {
    title: "Security",
    fields: [
      {
        name: "security_note",
        label: "Password and MFA",
        control: "note",
        text: "Password reset and MFA reset are audited admin actions. Both are not built yet.",
      },
    ],
  },
]

export const INVITE_FIELDS: readonly FieldGroup[] = [
  {
    title: "Invite",
    description: "The invitation expires after seven days.",
    fields: [
      { name: "name", label: "Name", control: "text", required: true, maxLength: 80 },
      { name: "email", label: "Email", control: "email", required: true },
      {
        name: "role",
        label: "Role",
        control: "select",
        required: true,
        defaultValue: "Editor",
        options: [
          { value: "Admin", label: "Admin" },
          { value: "Editor", label: "Editor" },
        ],
      },
    ],
  },
]
