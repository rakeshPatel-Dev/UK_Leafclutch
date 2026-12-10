import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { ServiceEditor } from "@/features/services/service-editor"
import { contentValues, loadCollection, readContent, toRecord } from "@/lib/api/content"

export const metadata: Metadata = { title: "Edit service" }
export const instant = false

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [categories, detail] = await Promise.all([
    loadCollection("service-categories"),
    readContent("services", id).catch(() => null),
  ])

  if (!detail) notFound()

  return (
    <ServiceEditor
      categories={categories}
      services={{ records: [toRecord(detail)], values: { [id]: contentValues(detail) } }}
    />
  )
}
