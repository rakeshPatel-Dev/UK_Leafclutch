import "server-only"

import { authedRequest } from "./server"
import type { Approval } from "./types"

const APPROVALS_PATH = "/admin/approvals"
const PAGE_LIMIT = 100

type ApprovalList = {
  items: Approval[]
  next_cursor: string | null
}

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
