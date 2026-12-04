import "server-only"

import { connection } from "next/server"

import { authedRequest } from "./server"
import type {
  Media,
  MediaCompleteRequest,
  MediaList,
  MediaPatch,
  MediaUploadRequest,
  MediaUploadResponse,
  SignedUrl,
} from "./types"

const MEDIA_PATH = "/admin/media"
const PAGE_LIMIT = 100

export async function listMedia(): Promise<Media[]> {
  // Reading the session uses the clock; force a request-time render.
  await connection()

  const items: Media[] = []
  let cursor: string | null = null

  do {
    const query = new URLSearchParams({ limit: String(PAGE_LIMIT) })
    if (cursor) query.set("cursor", cursor)

    const page = await authedRequest<MediaList>(`${MEDIA_PATH}?${query.toString()}`)
    items.push(...page.items)
    cursor = page.next_cursor
  } while (cursor)

  return items
}

export async function readMedia(id: string): Promise<Media> {
  return authedRequest<Media>(`${MEDIA_PATH}/${id}`)
}

export async function patchMedia(id: string, patch: MediaPatch): Promise<Media> {
  return authedRequest<Media>(`${MEDIA_PATH}/${id}`, { method: "PATCH", body: patch })
}

export async function deleteMedia(id: string): Promise<void> {
  await authedRequest<void>(`${MEDIA_PATH}/${id}`, { method: "DELETE" })
}

/** Private evidence gets a short-lived signed URL; public media gets its public URL. */
export async function readMediaUrl(id: string): Promise<SignedUrl> {
  return authedRequest<SignedUrl>(`${MEDIA_PATH}/${id}/signed-url`)
}

export async function requestMediaUpload(body: MediaUploadRequest): Promise<MediaUploadResponse> {
  return authedRequest<MediaUploadResponse>(`${MEDIA_PATH}/uploads`, { method: "POST", body })
}

export async function completeMediaUpload(body: MediaCompleteRequest): Promise<Media> {
  return authedRequest<Media>(MEDIA_PATH, { method: "POST", body })
}
