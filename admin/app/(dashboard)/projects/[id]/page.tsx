import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { ProjectEditor } from "@/features/projects/project-editor"
import { loadCollection } from "@/lib/api/content"

export const metadata: Metadata = { title: "Edit project" }
export const instant = false

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [categories, projects] = await Promise.all([
    loadCollection("service-categories"),
    loadCollection("projects"),
  ])
  const record = projects.records.find((entry) => entry.id === id)

  if (!record) notFound()

  return (
    <ProjectEditor
      categories={categories}
      projects={{ records: [record], values: { [id]: projects.values[id] ?? {} } }}
    />
  )
}
