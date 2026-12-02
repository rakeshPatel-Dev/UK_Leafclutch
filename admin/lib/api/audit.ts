import "server-only"

import { authedRequest } from "./server"
import type { AuditEntry, AuditList } from "./types"

const AUDIT_PATH = "/admin/audit"
const PAGE_LIMIT = 100

export type AuditQuery = {
  from?: string
  to?: string
  actor_id?: string
  entity_type?: string
}

export async function listAudit(query: AuditQuery = {}): Promise<AuditEntry[]> {
  const items: AuditEntry[] = []
  let cursor: string | null = null

  do {
    const params = new URLSearchParams({ limit: String(PAGE_LIMIT) })
    if (cursor) params.set("cursor", cursor)
    if (query.from) params.set("from", query.from)
    if (query.to) params.set("to", query.to)
    if (query.actor_id) params.set("actor_id", query.actor_id)
    if (query.entity_type) params.set("entity_type", query.entity_type)

    const page = await authedRequest<AuditList>(`${AUDIT_PATH}?${params.toString()}`)
    items.push(...page.items)
    cursor = page.next_cursor
  } while (cursor)

  return items
}
