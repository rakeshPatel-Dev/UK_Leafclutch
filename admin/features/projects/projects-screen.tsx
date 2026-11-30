"use client"

import { projectFieldGroups } from "@/config/project-fields"
import { CollectionScreen, type CollectionViewConfig } from "@/features/content/collection-screen"
import { asString } from "@/lib/forms"
import { PROJECT_RECORDS, PROJECT_VALUES } from "@/lib/mock/projects"
import { CATEGORY_RECORDS, CATEGORY_VALUES } from "@/lib/mock/services"
import type { FieldOption } from "@/lib/types/fields"

const CATEGORY_OPTIONS: readonly FieldOption[] = CATEGORY_RECORDS.map((record) => ({
  value: record.id,
  label: asString(CATEGORY_VALUES[record.id]?.name) || "Untitled category",
}))

function categoryLabel(id: string): string {
  return CATEGORY_OPTIONS.find((option) => option.value === id)?.label ?? ""
}

const VIEWS: CollectionViewConfig[] = [
  {
    id: "projects",
    label: "Projects",
    singular: "project",
    records: PROJECT_RECORDS,
    values: PROJECT_VALUES,
    title: (values) => asString(values.title),
    searchText: (values) => `${asString(values.title)} ${asString(values.client_need)}`,
    description: (id, snapshot) => {
      const category = categoryLabel(asString(snapshot.values.projects?.[id]?.service_category_id))
      return category ? `In the ${category} category` : "No service category"
    },
    groups: () => projectFieldGroups(CATEGORY_OPTIONS),
    meta: (id, snapshot) => {
      const technologies = snapshot.values.projects?.[id]?.technologies
      const count = Array.isArray(technologies) ? technologies.length : 0
      return `${count} ${count === 1 ? "technology" : "technologies"}`
    },
    create: () => ({
      record: {
        id: crypto.randomUUID(),
        slug: "untitled",
        draft_state: "draft",
        draft_version_id: null,
        published_version_id: null,
        updatedBy: "You",
        updatedAt: "Just now",
      },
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
    }),
  },
]

export function ProjectsScreen() {
  return <CollectionScreen label="Projects" views={VIEWS} />
}
