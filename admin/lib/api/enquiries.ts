import "server-only"

import { authedRequest } from "./server"
import type { EnquiryDetail, EnquiryList, EnquiryNote, EnquiryPatch } from "./types"

const ENQUIRIES_PATH = "/admin/enquiries"
const PAGE_LIMIT = 100

/**
 * Load every enquiry with its notes.
 *
 * The list omits notes, so each row takes one detail read. Enquiries are
 * retention-limited (24 months) and the inbox is small; revisit if that
 * changes.
 */
export async function listEnquiries(): Promise<EnquiryDetail[]> {
  const items: EnquiryDetail[] = []
  let cursor: string | null = null

  do {
    const query = new URLSearchParams({ limit: String(PAGE_LIMIT) })
    if (cursor) query.set("cursor", cursor)

    const page = await authedRequest<EnquiryList>(`${ENQUIRIES_PATH}?${query.toString()}`)
    items.push(...page.items)
    cursor = page.next_cursor
  } while (cursor)

  return Promise.all(items.map((item) => readEnquiry(item.id)))
}

export async function readEnquiry(id: string): Promise<EnquiryDetail> {
  return authedRequest<EnquiryDetail>(`${ENQUIRIES_PATH}/${id}`)
}

export async function patchEnquiry(id: string, patch: EnquiryPatch): Promise<EnquiryDetail> {
  return authedRequest<EnquiryDetail>(`${ENQUIRIES_PATH}/${id}`, { method: "PATCH", body: patch })
}

export async function addEnquiryNote(id: string, body: string): Promise<EnquiryNote> {
  return authedRequest<EnquiryNote>(`${ENQUIRIES_PATH}/${id}/notes`, {
    method: "POST",
    body: { body },
  })
}
