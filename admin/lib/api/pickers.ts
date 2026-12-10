import "server-only"

import { cacheLife } from "next/cache"

import { asFormValues, asString } from "@/lib/forms"
import type { PickerRecord, PickerRecords } from "@/lib/types/pickers"
import { contentValues, listContent, readContent } from "./content"
import { listMedia } from "./media"
import type { Collection } from "./types"

type LoadedRecord = {
  id: string
  values: ReturnType<typeof asFormValues>
}

async function recordsOf(collection: Collection): Promise<LoadedRecord[]> {
  const summaries = await listContent(collection)
  const details = await Promise.all(summaries.map((item) => readContent(collection, item.id)))

  return details.map((detail) => ({ id: detail.id, values: asFormValues(contentValues(detail)) }))
}

function trim(value: string, length = 70): string {
  return value.length > length ? `${value.slice(0, length - 1)}…` : value
}

/**
 * Records the content pickers point at, loaded once per dashboard render.
 *
 * Collection lists carry no titles, so each record takes a detail read.
 * Collections are small; revisit if one grows large.
 */
export async function loadPickerRecords(): Promise<PickerRecords> {
  "use cache: private"
  cacheLife({ stale: 60 })

  const [services, categories, projects, proof, media] = await Promise.all([
    recordsOf("services"),
    recordsOf("service-categories"),
    recordsOf("projects"),
    recordsOf("proof-items"),
    listMedia(),
  ])

  const categoryName = new Map(
    categories.map((record) => [record.id, asString(record.values.name)]),
  )

  const serviceRecords: PickerRecord[] = services.map((record) => ({
    id: record.id,
    title: asString(record.values.title) || "Untitled service",
    meta: trim(asString(record.values.short_description)),
    group: categoryName.get(asString(record.values.category_id)) || "Uncategorised",
  }))

  const projectRecords: PickerRecord[] = projects.map((record) => ({
    id: record.id,
    title: asString(record.values.title) || "Untitled project",
    meta: trim(asString(record.values.client_need)),
    group: "Projects",
  }))

  const figures: PickerRecord[] = []
  const testimonials: PickerRecord[] = []

  for (const record of proof) {
    const payload = asFormValues(record.values.payload)
    const kind = asString(payload.kind)

    if (kind === "figure") {
      figures.push({
        id: record.id,
        title: asString(payload.label) || "Untitled figure",
        meta: asString(payload.value),
        group: "Proof figures",
      })
    } else if (kind === "testimonial") {
      testimonials.push({
        id: record.id,
        title: asString(payload.attribution_name) || "Untitled testimonial",
        meta: trim(asString(payload.quote)),
        group: "Testimonials",
      })
    }
  }

  const mediaRecords: PickerRecord[] = media
    .filter((record) => record.visibility === "public" && record.deleted_at === null)
    .map((record) => {
      const type = record.mime_type.split("/")[1]?.toUpperCase() ?? "FILE"
      const dimensions = record.width && record.height ? `${record.width} × ${record.height}` : "—"

      return {
        id: record.id,
        title: record.original_filename,
        meta: `${type} · ${dimensions}`,
        group: type,
      }
    })

  return {
    service: serviceRecords,
    project: projectRecords,
    proof_figure: figures,
    testimonial: testimonials,
    media: mediaRecords,
  }
}
