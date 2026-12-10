import "server-only"

import { cacheLife } from "next/cache"

import { ApiError } from "./errors"
import { authedRequest, fetchPage, listAllPages, type CursorPage } from "./server"
import type {
  Media,
  MediaCompleteRequest,
  MediaPatch,
  MediaUploadRequest,
  MediaUploadResponse,
  SignedUrl,
} from "./types"

const MEDIA_PATH = "/admin/media"
const MEDIA_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Reject a non-UUID id before it reaches the URL. `fetch` normalises `..`
 * segments, so an encoded route param could otherwise retarget the request.
 */
function mediaPath(id: string): string {
  if (!MEDIA_ID_PATTERN.test(id)) {
    throw new ApiError({
      status: 400,
      code: "invalid_id",
      message: "That media item could not be found.",
    })
  }

  return `${MEDIA_PATH}/${id}`
}

export async function listMedia(): Promise<Media[]> {
  // Private cache: session-scoped, reused by the client router for the stale window.
  "use cache: private"
  cacheLife({ stale: 60 })

  return listAllPages<Media>(MEDIA_PATH)
}

/** One page of media, filtered by the params the contract supports. */
export async function listMediaPage(
  filters: { q?: string; visibility?: "public" | "private" } = {},
  cursor: string | null = null,
): Promise<CursorPage<Media>> {
  "use cache: private"
  cacheLife({ stale: 60 })

  return fetchPage<Media>(MEDIA_PATH, { q: filters.q, visibility: filters.visibility }, cursor)
}

export async function readMedia(id: string): Promise<Media> {
  return authedRequest<Media>(mediaPath(id))
}

export async function patchMedia(id: string, patch: MediaPatch): Promise<Media> {
  return authedRequest<Media>(mediaPath(id), { method: "PATCH", body: patch })
}

export async function deleteMedia(id: string): Promise<void> {
  await authedRequest<void>(mediaPath(id), { method: "DELETE" })
}

/** Private evidence gets a short-lived signed URL; public media gets its public URL. */
export async function readMediaUrl(id: string): Promise<SignedUrl> {
  return authedRequest<SignedUrl>(`${mediaPath(id)}/signed-url`)
}

export async function requestMediaUpload(body: MediaUploadRequest): Promise<MediaUploadResponse> {
  return authedRequest<MediaUploadResponse>(`${MEDIA_PATH}/uploads`, { method: "POST", body })
}

export async function completeMediaUpload(body: MediaCompleteRequest): Promise<Media> {
  return authedRequest<Media>(MEDIA_PATH, { method: "POST", body })
}
