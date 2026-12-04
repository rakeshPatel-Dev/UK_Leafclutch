import "server-only"

import { connection } from "next/server"

import { SECTION_DEFINITIONS } from "@/config/section-fields"
import { contentState } from "@/lib/content-state"
import { asFormValues, asString } from "@/lib/forms"
import type { FormValues } from "@/lib/types/forms"
import type { ContentStatus } from "./types"
import { loadApprovalTargets, listApprovals, type ApprovalTarget } from "./approvals"
import { listAudit } from "./audit"
import { contentValues, listContent, readContent } from "./content"
import { listEnquiries } from "./enquiries"
import type { Collection } from "./types"

export type ReviewItem = {
  id: string
  title: string
  href: string
  section: string
  status: ContentStatus
  owner: string
  updated: string
}

export type ExpiringApproval = {
  id: string
  recordTitle: string
  recordKind: string
  href: string
  expires: string
  daysLeft: number
}

export type ActivityEntry = {
  id: string
  summary: string
  actor: string
  time: string
}

export type DashboardStat = {
  id: "review" | "enquiries" | "approvals" | "published"
  label: string
  value: number
  note: string
}

export type DashboardData = {
  stats: DashboardStat[]
  awaitingReview: ReviewItem[]
  approvalsExpiring: ExpiringApproval[]
  recentActivity: ActivityEntry[]
}

const REVIEWED_COLLECTIONS: { collection: Collection; section: string }[] = [
  { collection: "services", section: "Service" },
  { collection: "service-categories", section: "Service group" },
  { collection: "projects", section: "Project" },
  { collection: "proof-items", section: "Proof" },
  { collection: "faqs", section: "FAQ" },
  { collection: "legal-pages", section: "Legal page" },
  { collection: "page-sections", section: "Page section" },
]

const SECTION_TITLE = new Map<string, string>(
  Object.values(SECTION_DEFINITIONS).map((section) => [section.type, section.title]),
)

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "Europe/London",
})

const relative = new Intl.RelativeTimeFormat("en-GB", { numeric: "auto" })

function titleFor(collection: Collection, values: FormValues): string {
  switch (collection) {
    case "service-categories":
      return asString(values.name) || "Untitled service group"
    case "proof-items": {
      const payload = asFormValues(values.payload)
      const kind = asString(payload.kind)

      if (kind === "figure") return asString(payload.label) || "Untitled figure"
      if (kind === "testimonial") return asString(payload.attribution_name) || "Untitled quote"
      return asString(payload.organisation_name) || "Untitled logo"
    }
    case "faqs":
      return asString(values.question) || "Untitled question"
    case "page-sections": {
      const payload = asFormValues(values.payload)
      return SECTION_TITLE.get(asString(payload.section_key)) ?? "Page section"
    }
    default:
      return asString(values.title) || "Untitled record"
  }
}

function hrefFor(collection: Collection, id: string): string {
  switch (collection) {
    case "projects":
      return `/projects/${id}`
    case "services":
    case "service-categories":
      return "/services"
    case "proof-items":
      return "/proof"
    case "faqs":
      return "/faqs"
    case "legal-pages":
      return "/legal"
    case "page-sections":
      return "/sections"
    case "products":
      return "/services"
    case "site-settings":
      return "/settings"
  }
}

function timeAgo(iso: string): string {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ""

  const minutes = Math.round((then - Date.now()) / 60_000)

  if (Math.abs(minutes) < 60) return relative.format(minutes, "minute")

  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relative.format(hours, "hour")

  return relative.format(Math.round(hours / 24), "day")
}

function daysUntil(date: string): number {
  const target = new Date(`${date}T00:00:00Z`).getTime()
  const today = new Date()
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())

  return Math.round((target - start) / 86_400_000)
}

async function loadReviewItems(): Promise<ReviewItem[]> {
  const batches = await Promise.all(
    REVIEWED_COLLECTIONS.map(async ({ collection, section }) => {
      const summaries = await listContent(collection)
      const pending = summaries.filter(
        (item) =>
          contentState({
            draft_state: item.draft_state,
            draft_version_id: item.draft_version_id ?? null,
            published_version_id: item.published_version_id ?? null,
          }) !== "published",
      )

      return Promise.all(
        pending.map(async (item) => {
          const detail = await readContent(collection, item.id)

          return {
            id: item.id,
            title: titleFor(collection, asFormValues(contentValues(detail))),
            href: hrefFor(collection, item.id),
            section,
            status: item.draft_state,
            owner: item.updated_by?.name ?? "Unknown",
            updated: timeAgo(item.updated_at),
          }
        }),
      )
    }),
  )

  return batches.flat()
}

/** Counts and queues the dashboard shows, from the list endpoints. */
export async function loadDashboard(): Promise<DashboardData> {
  await connection()

  const since = new Date()
  since.setDate(since.getDate() - 30)

  const [awaitingReview, enquiries, approvals, recent, approvalTargets] = await Promise.all([
    loadReviewItems(),
    listEnquiries(),
    listApprovals("active"),
    listAudit(),
    loadApprovalTargets(),
  ])

  const targetByVersion = new Map<string, ApprovalTarget>()
  for (const target of approvalTargets) {
    for (const versionId of target.versionIds) {
      targetByVersion.set(versionId, target)
    }
  }

  const newEnquiries = enquiries.filter((enquiry) => enquiry.status === "New").length

  const approvalsExpiring = approvals
    .flatMap((approval) => {
      if (!approval.expires_on) return []
      const daysLeft = daysUntil(approval.expires_on)
      if (daysLeft < 0 || daysLeft > 14) return []

      const versionId = approval.project_version_id ?? approval.proof_item_version_id ?? null
      const target = versionId ? targetByVersion.get(versionId) : undefined
      const recordKind =
        target?.collection === "projects"
          ? "Project approval"
          : target?.collection === "proof-items"
            ? "Proof approval"
            : "Client approval"

      return [
        {
          id: approval.id,
          recordTitle: target?.title ?? "Approved content",
          recordKind,
          href:
            target?.collection === "projects"
              ? `/projects/${target.id}`
              : target?.collection === "proof-items"
                ? "/proof"
                : "/approvals",
          expires: dateFormat.format(new Date(`${approval.expires_on}T00:00:00Z`)),
          daysLeft,
        },
      ]
    })
    .sort((left, right) => left.daysLeft - right.daysLeft)

  const publishedCount = recent.filter(
    (entry) =>
      entry.action === "content.publish" && new Date(entry.created_at).getTime() >= since.getTime(),
  ).length

  return {
    stats: [
      {
        id: "review",
        label: "Awaiting review",
        value: awaitingReview.length,
        note: "Drafts and submitted items",
      },
      {
        id: "enquiries",
        label: "New enquiries",
        value: newEnquiries,
        note: "Not yet picked up",
      },
      {
        id: "approvals",
        label: "Approvals expiring",
        value: approvalsExpiring.length,
        note: "Within 14 days",
      },
      {
        id: "published",
        label: "Published, 30 days",
        value: publishedCount,
        note: "Content publishes",
      },
    ],
    awaitingReview: awaitingReview.sort((left, right) => left.title.localeCompare(right.title)),
    approvalsExpiring,
    recentActivity: recent.slice(0, 4).map((entry) => ({
      id: entry.id,
      summary: entry.summary,
      actor: entry.actor?.name ?? "System",
      time: timeAgo(entry.created_at),
    })),
  }
}
