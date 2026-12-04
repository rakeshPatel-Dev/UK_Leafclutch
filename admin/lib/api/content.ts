import "server-only"

import { connection } from "next/server"

import { SECTION_DEFINITIONS } from "@/config/section-fields"
import type { ContentRecord, ContentState } from "@/lib/content-state"
import { contentState } from "@/lib/content-state"
import { asFormValues, isFormValues } from "@/lib/forms"
import { SECTION_KEYS, type SectionKey } from "@/lib/types/content"
import type { FormValues } from "@/lib/types/forms"
import { ApiError } from "./errors"
import { authedRequest } from "./server"
import type {
  Collection,
  ContentItemDetail,
  ContentItemList,
  ContentItemSummary,
  ContentVersion,
  ContentVersionList,
  ContentVersionSummary,
} from "./types"

const CONTENT_PATH = "/admin/content"
const PAGE_LIMIT = 100

export type LoadedCollection = {
  records: ContentRecord[]
  values: Record<string, FormValues>
}

function formatUpdated(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ""

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

export function toRecord(item: ContentItemSummary): ContentRecord {
  return {
    id: item.id,
    slug: item.slug ?? "",
    draft_state: item.draft_state,
    draft_version_id: item.draft_version_id ?? null,
    published_version_id: item.published_version_id ?? null,
    kind: item.kind ?? null,
    approval: item.approval ?? null,
    updatedBy: item.updated_by?.name ?? "Unknown",
    updatedAt: formatUpdated(item.updated_at),
  }
}

export async function listContent(collection: Collection): Promise<ContentItemSummary[]> {
  const items: ContentItemSummary[] = []
  let cursor: string | null = null

  do {
    const query = new URLSearchParams({ limit: String(PAGE_LIMIT) })
    if (cursor) query.set("cursor", cursor)

    const page = await authedRequest<ContentItemList>(
      `${CONTENT_PATH}/${collection}?${query.toString()}`,
    )
    items.push(...page.items)
    cursor = page.next_cursor
  } while (cursor)

  return items
}

export async function readContent(collection: Collection, id: string): Promise<ContentItemDetail> {
  return authedRequest<ContentItemDetail>(`${CONTENT_PATH}/${collection}/${id}`)
}

/** The editable payload, preferring the draft and falling back to published. */
export function contentValues(detail: ContentItemDetail): FormValues {
  return (detail.draft?.data ?? detail.published?.data ?? {}) as FormValues
}

/**
 * Read a collection and hydrate every record's editable payload.
 *
 * The list endpoint returns summaries only, so each record needs one detail
 * read. Collections are small (tens of records); revisit if one grows large.
 */
export async function loadCollection(collection: Collection): Promise<LoadedCollection> {
  // Reading the Supabase session uses the clock; force a request-time render.
  await connection()

  const summaries = await listContent(collection)
  const details = await Promise.all(summaries.map((item) => readContent(collection, item.id)))

  return {
    records: details.map(toRecord),
    values: Object.fromEntries(details.map((detail) => [detail.id, contentValues(detail)])),
  }
}

export type LoadedSingleton = {
  record: ContentRecord
  values: FormValues
}

/** Read a singleton collection such as `site-settings` (one fixed record). */
export async function loadSingleton(collection: Collection): Promise<LoadedSingleton> {
  await connection()

  const items = await listContent(collection)
  const first = items[0]

  if (!first) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: "That record has not been seeded yet.",
    })
  }

  const detail = await readContent(collection, first.id)

  return { record: toRecord(detail), values: contentValues(detail) }
}

export type SectionMeta = {
  status: ContentState
  revision: number
  updatedBy: string
  updatedAt: string
}

export type LoadedSection = {
  record: ContentRecord
  values: FormValues
  meta: SectionMeta
}

/**
 * Read the ten fixed landing-page sections keyed by the admin's section key.
 *
 * The wire identifies a section by its `section_key` (`proof_figures`), while
 * the editor uses a shorter route key (`proof`); the field registry holds the
 * mapping in `type`.
 */
export async function loadSections(): Promise<Record<SectionKey, LoadedSection>> {
  await connection()

  const summaries = await listContent("page-sections")
  const details = await Promise.all(summaries.map((item) => readContent("page-sections", item.id)))
  const byType = new Map<string, LoadedSection>()

  for (const detail of details) {
    const record = toRecord(detail)
    const payload = asFormValues(contentValues(detail).payload)
    const type = typeof payload.section_key === "string" ? payload.section_key : ""

    byType.set(type, {
      record,
      values: payload,
      meta: {
        status: contentState(record),
        revision: detail.draft?.version_number ?? detail.published?.version_number ?? 0,
        updatedBy: record.updatedBy,
        updatedAt: record.updatedAt,
      },
    })
  }

  const sections = {} as Record<SectionKey, LoadedSection>

  for (const key of SECTION_KEYS) {
    const section = byType.get(SECTION_DEFINITIONS[key].type)
    if (section) sections[key] = section
  }

  return sections
}

export async function saveDraft(
  collection: Collection,
  id: string,
  data: FormValues,
  expectedVersionId: string | null,
): Promise<ContentVersion> {
  return authedRequest<ContentVersion>(`${CONTENT_PATH}/${collection}/${id}/draft`, {
    method: "PUT",
    body: { data: contentPayload(data), expected_version_id: expectedVersionId },
  })
}

/** The contract stores an unset optional string as `null`; `""` fails `NonEmptyStr`. */
function contentPayload(data: FormValues): FormValues {
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => {
      if (typeof value === "string" && value.trim() === "") return [key, null]
      if (isFormValues(value)) return [key, contentPayload(value)]
      return [key, value]
    }),
  )
}

export async function createContent(
  collection: Collection,
  data: FormValues,
  slug?: string,
  kind?: string,
): Promise<ContentItemDetail> {
  return authedRequest<ContentItemDetail>(`${CONTENT_PATH}/${collection}`, {
    method: "POST",
    body: { data: contentPayload(data), slug: slug ?? null, kind: kind ?? null },
  })
}

export async function deleteContent(collection: Collection, id: string): Promise<void> {
  await authedRequest<void>(`${CONTENT_PATH}/${collection}/${id}`, { method: "DELETE" })
}

export async function publishContent(
  collection: Collection,
  id: string,
): Promise<ContentItemDetail> {
  return authedRequest<ContentItemDetail>(`${CONTENT_PATH}/${collection}/${id}/publish`, {
    method: "POST",
    body: {},
  })
}

export async function submitForReview(
  collection: Collection,
  id: string,
): Promise<ContentItemDetail> {
  return authedRequest<ContentItemDetail>(`${CONTENT_PATH}/${collection}/${id}/submit`, {
    method: "POST",
  })
}

export async function unpublishContent(
  collection: Collection,
  id: string,
): Promise<ContentItemDetail> {
  return authedRequest<ContentItemDetail>(`${CONTENT_PATH}/${collection}/${id}/unpublish`, {
    method: "POST",
  })
}

export async function rollbackContent(
  collection: Collection,
  id: string,
  versionId: string,
): Promise<ContentItemDetail> {
  return authedRequest<ContentItemDetail>(`${CONTENT_PATH}/${collection}/${id}/rollback`, {
    method: "POST",
    body: { version_id: versionId },
  })
}

export async function approveLegalPage(id: string, versionId: string): Promise<ContentItemDetail> {
  return authedRequest<ContentItemDetail>(`/admin/legal-pages/${id}/approve`, {
    method: "POST",
    body: { version_id: versionId },
  })
}

export async function listVersions(
  collection: Collection,
  id: string,
): Promise<ContentVersionSummary[]> {
  const items: ContentVersionSummary[] = []
  let cursor: string | null = null

  do {
    const query = new URLSearchParams({ limit: String(PAGE_LIMIT) })
    if (cursor) query.set("cursor", cursor)

    const page = await authedRequest<ContentVersionList>(
      `${CONTENT_PATH}/${collection}/${id}/versions?${query.toString()}`,
    )
    items.push(...page.items)
    cursor = page.next_cursor
  } while (cursor)

  return items
}
