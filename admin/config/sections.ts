import {
  BadgeCheck,
  FolderKanban,
  Images,
  Inbox,
  MessageCircleQuestion,
  PanelsTopLeft,
  Scale,
  ScrollText,
  Settings2,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react"

export type SectionKey =
  | "sections"
  | "services"
  | "projects"
  | "proof"
  | "faqs"
  | "media"
  | "legal"
  | "enquiries"
  | "settings"
  | "users"
  | "audit"

export type Section = {
  title: string
  description: string
  icon: LucideIcon
  planned: string[]
  waitingOn?: string
}

export const sections: Record<SectionKey, Section> = {
  sections: {
    title: "Page sections",
    description:
      "Edit the landing page one section at a time. Layout, spacing and colour stay in code.",
    icon: PanelsTopLeft,
    planned: [
      "Grouped fields per section, from Header and Hero through to Footer",
      "Character limits and help text on every field",
      "Show or hide optional sections without touching the order",
      "Warn before leaving with unsaved changes",
    ],
  },
  services: {
    title: "Services",
    description: "The services listed on the site, written around the problem each one solves.",
    icon: Wrench,
    planned: [
      "Create, edit and reorder services",
      "Draft, review and publish states",
      "Title, summary, outcomes and related proof",
    ],
  },
  projects: {
    title: "Projects",
    description: "Case studies, ordered by the order they appear on the site.",
    icon: FolderKanban,
    planned: [
      "Case study detail: client, problem, work and result",
      "Client approval recorded before publishing",
      "Linked figures that must have an approval record",
    ],
  },
  proof: {
    title: "Proof",
    description: "Figures, testimonials and client logos, each backed by a written approval.",
    icon: BadgeCheck,
    planned: [
      "Approval records with who approved, when, and an expiry date",
      "Items hidden from the site when approval lapses",
      "Withdraw an approval and see what it hides",
    ],
  },
  faqs: {
    title: "FAQs",
    description: "Questions and answers, in the order they appear on the page.",
    icon: MessageCircleQuestion,
    planned: [
      "Question and answer pairs",
      "Reorder with keyboard support",
      "Show or hide individual items",
    ],
  },
  media: {
    title: "Media",
    description: "Images and files used across the site.",
    icon: Images,
    planned: [
      "Upload with type and size checks",
      "Alt text required before an image can be used",
      "Public or private visibility per file",
    ],
    waitingOn: "Storage and upload endpoints",
  },
  legal: {
    title: "Legal pages",
    description: "Privacy notice, cookies, terms and the accessibility statement.",
    icon: Scale,
    planned: [
      "Long-form text editing with structured output",
      "Version history for each published revision",
      "Publishing limited to admins",
    ],
    waitingOn: "Legal copy from the client",
  },
  enquiries: {
    title: "Enquiries",
    description: "Messages from the contact form, with the status of each one.",
    icon: Inbox,
    planned: [
      "Status, internal notes and assignment",
      "Search and filter by date and status",
      "Export and delete with confirmation",
    ],
    waitingOn: "Enquiry storage and email alerts",
  },
  settings: {
    title: "Site settings",
    description: "Contact details, footer text and the links shared across every page.",
    icon: Settings2,
    planned: ["Contact details and UK hours", "Footer blurb and link groups", "Social profiles"],
  },
  users: {
    title: "Users",
    description: "Who can sign in, and what they can do.",
    icon: Users,
    planned: ["Invite a user", "Change role between admin and editor", "Deactivate access"],
    waitingOn: "Authentication and user endpoints",
  },
  audit: {
    title: "Audit log",
    description: "A record of every administrative action.",
    icon: ScrollText,
    planned: [
      "Filter by user, action, item and date",
      "Read-only, exportable",
      "Retained per the privacy notice",
    ],
    waitingOn: "Audit entries from the backend",
  },
}
