"use client"

import { CATEGORY_FIELDS, serviceFieldGroups } from "@/config/service-fields"
import {
  CollectionScreen,
  type CollectionSnapshot,
  type CollectionViewConfig,
} from "@/features/content/collection-screen"
import type { LoadedCollection } from "@/lib/api/content"
import { asString } from "@/lib/forms"
import type { ContentRecord } from "@/lib/content-state"
import type { FieldOption } from "@/lib/types/fields"
import type { FormValues } from "@/lib/types/forms"

function text(values: FormValues | undefined, field: string): string {
  return asString(values?.[field])
}

function categoryOptions(snapshot: CollectionSnapshot): FieldOption[] {
  return (snapshot.records.categories ?? []).map((record) => ({
    value: record.id,
    label: text(snapshot.values.categories?.[record.id], "name") || "Untitled category",
  }))
}

function categoryName(snapshot: CollectionSnapshot, id: string): string {
  if (!id) return ""
  return text(snapshot.values.categories?.[id], "name") || "Unknown category"
}

function newRecord(id: string): ContentRecord {
  return {
    id,
    slug: "untitled",
    draft_state: "draft",
    draft_version_id: null,
    published_version_id: null,
    revision: 0,
    updatedBy: "You",
    updatedAt: "Just now",
  }
}

function buildViews(
  categories: LoadedCollection,
  services: LoadedCollection,
): CollectionViewConfig[] {
  return [
    {
      id: "services",
      collection: "services",
      path: "/services",
      label: "Services",
      singular: "service",
      records: services.records,
      values: services.values,
      title: (values) => text(values, "title"),
      searchText: (values) => `${text(values, "title")} ${text(values, "short_description")}`,
      description: (id, snapshot) => {
        const name = categoryName(snapshot, text(snapshot.values.services?.[id], "category_id"))
        return name ? `In the ${name} category` : "No category yet"
      },
      groups: (snapshot) => serviceFieldGroups(categoryOptions(snapshot)),
      filter: { field: "category_id", options: categoryOptions },
      meta: (id, snapshot) =>
        categoryName(snapshot, text(snapshot.values.services?.[id], "category_id")) ||
        "No category",
      create: (snapshot) => {
        const id = crypto.randomUUID()

        return {
          record: newRecord(id),
          slug: `untitled-${id.slice(0, 8)}`,
          values: {
            collection: "services",
            category_id: snapshot.records.categories?.[0]?.id ?? "",
            title: "Untitled service",
            short_description: "Not set",
            long_description: null,
            icon_media_id: null,
          },
        }
      },
    },
    {
      id: "categories",
      collection: "service-categories",
      path: "/services",
      label: "Categories",
      singular: "category",
      records: categories.records,
      values: categories.values,
      title: (values) => text(values, "name"),
      description: () => "Groups related services under one heading.",
      groups: () => CATEGORY_FIELDS,
      meta: (id, snapshot) => {
        const usedBy = (snapshot.records.services ?? []).filter(
          (service) => text(snapshot.values.services?.[service.id], "category_id") === id,
        ).length

        return `${usedBy} ${usedBy === 1 ? "service" : "services"}`
      },
      create: () => {
        const id = crypto.randomUUID()

        return {
          record: newRecord(id),
          slug: `untitled-${id.slice(0, 8)}`,
          values: {
            collection: "service-categories",
            name: "Untitled category",
            description: null,
          },
        }
      },
    },
  ]
}

export function ServicesScreen({
  categories,
  services,
}: {
  categories: LoadedCollection
  services: LoadedCollection
}) {
  return <CollectionScreen label="Service views" views={buildViews(categories, services)} />
}
