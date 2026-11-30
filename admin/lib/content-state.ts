import type { ContentStatus } from "@/lib/api/types"

/**
 * What an editor sees, derived from the version pointers.
 *
 * The API only stores `draft` or `in_review` on a version. "Published" and
 * "unpublished changes" are read from the published pointer, so the UI must
 * derive them rather than expect a status field.
 */
export type ContentState = "draft" | "in_review" | "published" | "unpublished_changes"

export type VersionPointers = {
  draft_state: ContentStatus
  draft_version_id: string | null
  published_version_id: string | null
}

/** The summary fields every collection screen reads from a list response. */
export type ContentRecord = VersionPointers & {
  id: string
  slug: string
  /** Set on proof items, where the kind is fixed on the identity. */
  kind?: string | null
  updatedBy: string
  updatedAt: string
}

export function contentState({
  draft_state,
  draft_version_id,
  published_version_id,
}: VersionPointers): ContentState {
  if (!published_version_id) return draft_state
  if (draft_version_id && draft_version_id !== published_version_id) {
    return "unpublished_changes"
  }

  return "published"
}

const LABELS: Record<ContentState, string> = {
  draft: "Draft",
  in_review: "In review",
  published: "Published",
  unpublished_changes: "Unpublished changes",
}

export function contentStateLabel(state: ContentState): string {
  return LABELS[state]
}
