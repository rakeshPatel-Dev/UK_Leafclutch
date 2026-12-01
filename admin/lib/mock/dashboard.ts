import type { ContentStatus } from "@/lib/types/content"

export type ReviewItem = {
  id: string
  title: string
  section: string
  status: ContentStatus
  owner: string
  updated: string
}

export type Approval = {
  id: string
  name: string
  kind: string
  expires: string
  daysLeft: number
}

export type ActivityEntry = {
  id: string
  summary: string
  actor: string
  time: string
}

export const stats = [
  { id: "review", label: "Awaiting review", value: 5, note: "Oldest 2 days" },
  { id: "enquiries", label: "New enquiries", value: 5, note: "2 unassigned" },
  { id: "approvals", label: "Approvals expiring", value: 2, note: "Within 14 days" },
  { id: "published", label: "Published, 30 days", value: 7, note: "Last 2 days ago" },
] as const

export const awaitingReview: ReviewItem[] = [
  {
    id: "svc-web-development",
    title: "Web development service copy",
    section: "Service",
    status: "in_review",
    owner: "Rakesh Shrestha",
    updated: "2 hours ago",
  },
  {
    id: "prj-halcyon-retail",
    title: "Halcyon Retail case study",
    section: "Project",
    status: "draft",
    owner: "Susan Gurung",
    updated: "5 hours ago",
  },
  {
    id: "proof-iso-27001",
    title: "ISO 27001 certification figure",
    section: "Proof",
    status: "in_review",
    owner: "Rakesh Shrestha",
    updated: "Yesterday",
  },
  {
    id: "section-how-we-work-3",
    title: "How we work, stage 3",
    section: "Page section",
    status: "draft",
    owner: "Susan Gurung",
    updated: "Yesterday",
  },
  {
    id: "faq-in-house-teams",
    title: "Do you work with in-house teams?",
    section: "FAQ",
    status: "in_review",
    owner: "Rakesh Shrestha",
    updated: "2 days ago",
  },
]

export const approvalsExpiring: Approval[] = [
  {
    id: "approval-halcyon-logo",
    name: "Halcyon Retail logo",
    kind: "Client logo",
    expires: "29 Nov 2026",
    daysLeft: 3,
  },
  {
    id: "approval-northwind-quote",
    name: "Northwind testimonial",
    kind: "Quote",
    expires: "8 Dec 2026",
    daysLeft: 12,
  },
]

export const recentActivity: ActivityEntry[] = [
  { id: "a1", summary: "Edited the hero section", actor: "Susan", time: "40 min ago" },
  { id: "a2", summary: "Published payment systems service", actor: "Rakesh", time: "2 hours ago" },
  { id: "a3", summary: "Moved careers FAQ to review", actor: "Susan", time: "5 hours ago" },
  { id: "a4", summary: "Updated the privacy notice", actor: "Sandesh", time: "Yesterday" },
]
