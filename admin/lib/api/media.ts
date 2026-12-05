import "server-only"

import { connection } from "next/server"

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

export async function listMedia(): Promise<Media[]> {
  // Reading the session uses the clock; force a request-time render.
  await connection()

  return listAllPages<Media>(MEDIA_PATH)
}

/** One page of media, filtered by the params the contract supports. */
export async function listMediaPage(
  filters: { q?: string; visibility?: "public" | "private" } = {},
  cursor: string | null = null,
): Promise<CursorPage<Media>> {
  return fetchPage<Media>(MEDIA_PATH, { q: filters.q, visibility: filters.visibility }, cursor)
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
