import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { ProjectEditor } from "@/features/projects/project-editor"
import { contentValues, loadCollection, readContent, toRecord } from "@/lib/api/content"

export const metadata: Metadata = { title: "Edit project" }
export const instant = false

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [categories, detail] = await Promise.all([
    loadCollection("service-categories"),
    readContent("projects", id).catch(() => null),
  ])

  if (!detail) notFound()

  return (
    <ProjectEditor
      categories={categories}
      projects={{ records: [toRecord(detail)], values: { [id]: contentValues(detail) } }}
    />
  )
}
