import "server-only"

import { connection } from "next/server"

import { asFormValues, asString } from "@/lib/forms"
import type { FormValues } from "@/lib/types/forms"
import { contentValues, listContent, readContent } from "./content"
import { authedRequest } from "./server"
import type { Approval, ApprovalCreate } from "./types"

const APPROVALS_PATH = "/admin/approvals"
const PAGE_LIMIT = 100

type ApprovalList = {
  items: Approval[]
  next_cursor: string | null
}

/** A record whose draft version can carry a client approval. */
export type ApprovalTarget = {
  id: string
  collection: "projects" | "proof-items"
  title: string
  /** The draft version an approval attaches to. */
  versionId: string
  /** Draft and published versions, for labelling older approval rows. */
  versionIds: string[]
  meta: string
}

const TARGET_COLLECTIONS = ["projects", "proof-items"] as const

export async function listApprovals(
  status?: "active" | "expired" | "revoked",
): Promise<Approval[]> {
  const items: Approval[] = []
  let cursor: string | null = null

  do {
    const query = new URLSearchParams({ limit: String(PAGE_LIMIT) })
    if (status) query.set("status", status)
    if (cursor) query.set("cursor", cursor)

    const page = await authedRequest<ApprovalList>(`${APPROVALS_PATH}?${query.toString()}`)
    items.push(...page.items)
    cursor = page.next_cursor
  } while (cursor)

  return items
}

export async function createApproval(body: ApprovalCreate): Promise<Approval> {
  return authedRequest<Approval>(APPROVALS_PATH, { method: "POST", body })
}

export async function revokeApproval(id: string): Promise<Approval> {
  return authedRequest<Approval>(`${APPROVALS_PATH}/${id}/revoke`, {
    method: "POST",
    body: {},
  })
}

function trim(value: string, length = 60): string {
  return value.length > length ? `${value.slice(0, length - 1)}…` : value
}

function titleFor(collection: (typeof TARGET_COLLECTIONS)[number], values: FormValues): string {
  if (collection === "projects") return asString(values.title) || "Untitled project"

  const payload = asFormValues(values.payload)

  switch (asString(payload.kind)) {
    case "figure":
      return asString(payload.label) || "Untitled figure"
    case "testimonial":
      return asString(payload.attribution_name) || "Untitled testimonial"
    case "logo":
      return asString(payload.organisation_name) || "Untitled logo"
    default:
      return "Untitled proof item"
  }
}

/**
 * Projects and proof items with a draft version, for the record picker.
 *
 * The approval list only carries version ids, so the screen resolves titles
 * from these records instead of a second contract field.
 */
export async function loadApprovalTargets(): Promise<ApprovalTarget[]> {
  await connection()

  const batches = await Promise.all(
    TARGET_COLLECTIONS.map(async (collection) => {
      const summaries = await listContent(collection)

      const targets = await Promise.all(
        summaries.map(async (summary): Promise<ApprovalTarget | null> => {
          if (!summary.draft_version_id) return null

          const detail = await readContent(collection, summary.id)
          const values = asFormValues(contentValues(detail))

          return {
            id: summary.id,
            collection,
            title: titleFor(collection, values),
            versionId: summary.draft_version_id,
            versionIds: [summary.draft_version_id, summary.published_version_id].filter(
              (id): id is string => Boolean(id),
            ),
            meta: trim(
              collection === "projects"
                ? asString(values.client_need)
                : asString(asFormValues(values.payload).context) ||
                    asString(asFormValues(values.payload).quote) ||
                    asString(asFormValues(values.payload).website_url),
            ),
          }
        }),
      )

      return targets
    }),
  )

  return batches.flat().filter((target): target is ApprovalTarget => target !== null)
}
