"use server"

import { revalidatePath } from "next/cache"

import {
  createContent,
  contentValues,
  publishContent,
  readContent,
  saveDraft,
  submitForReview,
  toRecord,
  unpublishContent,
} from "@/lib/api/content"
import type { Collection } from "@/lib/api/types"
import type { ContentRecord } from "@/lib/content-state"
import type { FormValues } from "@/lib/types/forms"
import { actionFailure, type ActionResult } from "./result"

export type SavedRecord = {
  record: ContentRecord
  values: FormValues
}

function failure(error: unknown): ActionResult<never> {
  return actionFailure(error)
}

export async function saveContentDraft(input: {
  collection: Collection
  id: string
  data: FormValues
  expectedVersionId: string | null
  path: string
}): Promise<ActionResult<ContentRecord>> {
  try {
    await saveDraft(input.collection, input.id, input.data, input.expectedVersionId)
    const detail = await readContent(input.collection, input.id)

    revalidatePath(input.path)

    return { ok: true, data: toRecord(detail) }
  } catch (error) {
    return failure(error)
  }
}

export async function createContentRecord(input: {
  collection: Collection
  data: FormValues
  slug?: string
  kind?: string
  path: string
}): Promise<ActionResult<SavedRecord>> {
  try {
    const detail = await createContent(input.collection, input.data, input.slug, input.kind)

    revalidatePath(input.path)

    return { ok: true, data: { record: toRecord(detail), values: contentValues(detail) } }
  } catch (error) {
    return failure(error)
  }
}

export async function publishContentRecord(input: {
  collection: Collection
  id: string
  path: string
}): Promise<ActionResult<ContentRecord>> {
  try {
    const detail = await publishContent(input.collection, input.id)

    revalidatePath(input.path)

    return { ok: true, data: toRecord(detail) }
  } catch (error) {
    return failure(error)
  }
}

export async function submitContentRecord(input: {
  collection: Collection
  id: string
  path: string
}): Promise<ActionResult<ContentRecord>> {
  try {
    const detail = await submitForReview(input.collection, input.id)

    revalidatePath(input.path)

    return { ok: true, data: toRecord(detail) }
  } catch (error) {
    return failure(error)
  }
}

export async function unpublishContentRecord(input: {
  collection: Collection
  id: string
  path: string
}): Promise<ActionResult<ContentRecord>> {
  try {
    const detail = await unpublishContent(input.collection, input.id)

    revalidatePath(input.path)

    return { ok: true, data: toRecord(detail) }
  } catch (error) {
    return failure(error)
  }
}
