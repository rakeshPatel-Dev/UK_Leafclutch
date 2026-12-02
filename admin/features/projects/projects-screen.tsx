"use client"

import { projectFieldGroups } from "@/config/project-fields"
import { CollectionScreen, type CollectionViewConfig } from "@/features/content/collection-screen"
import type { LoadedCollection } from "@/lib/api/content"
import { asString } from "@/lib/forms"
import type { ContentRecord } from "@/lib/content-state"
import type { FieldOption } from "@/lib/types/fields"

function categoryOptions(categories: LoadedCollection): FieldOption[] {
  return categories.records.map((record) => ({
    value: record.id,
    label: asString(categories.values[record.id]?.name) || "Untitled category",
  }))
}

function categoryLabel(options: readonly FieldOption[], id: string): string {
  return options.find((option) => option.value === id)?.label ?? ""
}

export function ProjectsScreen({
  categories,
  projects,
}: {
  categories: LoadedCollection
  projects: LoadedCollection
}) {
  const options = categoryOptions(categories)

  const views: CollectionViewConfig[] = [
    {
      id: "projects",
      collection: "projects",
      path: "/projects",
      label: "Projects",
      singular: "project",
      records: projects.records,
      values: projects.values,
      title: (values) => asString(values.title),
      searchText: (values) => `${asString(values.title)} ${asString(values.client_need)}`,
      description: (id, snapshot) => {
        const category = categoryLabel(
          options,
          asString(snapshot.values.projects?.[id]?.service_category_id),
        )
        return category ? `In the ${category} category` : "No service category"
      },
      groups: () => projectFieldGroups(options),
      meta: (id, snapshot) => {
        const technologies = snapshot.values.projects?.[id]?.technologies
        const count = Array.isArray(technologies) ? technologies.length : 0
        return `${count} ${count === 1 ? "technology" : "technologies"}`
      },
      create: () => {
        const id = crypto.randomUUID()
        const record: ContentRecord = {
          id,
          slug: "untitled",
          draft_state: "draft",
          draft_version_id: null,
          published_version_id: null,
          updatedBy: "You",
          updatedAt: "Just now",
        }

        return {
          record,
          slug: `untitled-${id.slice(0, 8)}`,
          values: {
            collection: "projects",
            title: "",
            client_need: "",
            work_done: "",
            result: "",
            technologies: [],
            service_category_id: "",
            media: [],
          },
        }
      },
    },
  ]

  return <CollectionScreen label="Projects" views={views} />
}
