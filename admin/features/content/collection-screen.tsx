"use client"

import { LayoutGroup, useReducedMotion } from "framer-motion"
import { Plus, Search } from "lucide-react"
import { useEffect, useState } from "react"
import { AnimatedList } from "@/components/shared/animated-list"
import { FilterPill } from "@/components/shared/filter-pill"
import { PageHeader } from "@/components/shared/page-header"
import { ViewTabs } from "@/components/shared/view-tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FieldGroupForm } from "@/features/content/field-group-form"
import {
  contentState,
  contentStateLabel,
  type ContentRecord,
  type ContentState,
} from "@/lib/content-state"
import { asString, cloneValues, isSameValues } from "@/lib/forms"
import type { FieldGroup, FieldOption } from "@/lib/types/fields"
import type { FormValues } from "@/lib/types/forms"
import { cn } from "@/lib/utils"

export type CollectionSnapshot = {
  records: Record<string, ContentRecord[]>
  values: Record<string, Record<string, FormValues>>
}

export type CollectionViewConfig = {
  id: string
  label: string
  /** Singular noun for the add button and an untitled record. */
  singular: string
  records: ContentRecord[]
  values: Record<string, FormValues>
  /** Builds the name shown in the rail, the header and the search. */
  title: (values: FormValues) => string
  /** Extra text searched alongside the title. */
  searchText?: (values: FormValues) => string
  description: (recordId: string, snapshot: CollectionSnapshot) => string | undefined
  groups: (snapshot: CollectionSnapshot) => readonly FieldGroup[]
  filter?: {
    field: string
    options: (snapshot: CollectionSnapshot) => readonly FieldOption[]
  }
  /** Extra rail meta after the state, such as a category name. */
  meta?: (recordId: string, snapshot: CollectionSnapshot) => string | undefined
  /** Omit for fixed collections that cannot be created from the UI. */
  create?: (snapshot: CollectionSnapshot) => { record: ContentRecord; values: FormValues }
}

type ViewState = {
  records: ContentRecord[]
  values: Record<string, FormValues>
  saved: Record<string, FormValues>
}

const STATE_DOTS: Record<ContentState, string> = {
  draft: "bg-muted-foreground",
  in_review: "bg-warning",
  published: "bg-success",
  unpublished_changes: "bg-warning",
}

function RecordRow({
  title,
  meta,
  state,
  dirty,
  selected,
  onSelect,
}: {
  title: string
  meta: string
  state: ContentState
  dirty: boolean
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      aria-current={selected ? "true" : undefined}
      onClick={onSelect}
      className={cn(
        "relative w-full rounded-2xl px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
        selected ? "bg-card shadow-sm ring-1 ring-border/60" : "hover:bg-background/60",
      )}
    >
      <span className="block truncate pr-4 text-[15px] font-medium">{title}</span>
      <span className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0 rounded-full", STATE_DOTS[state])}
        />
        <span className="truncate">{meta}</span>
      </span>
      {dirty ? (
        <>
          <span
            aria-hidden="true"
            className="absolute top-3 right-3 size-1.5 rounded-full bg-warning"
          />
          <span className="sr-only">Unsaved changes</span>
        </>
      ) : null}
    </button>
  )
}

/**
 * Master–detail editor for a versioned collection.
 *
 * Views are sibling collections or fixed groups of one collection. Each view
 * owns its own records, drafts and saved copies; the header and the actions
 * follow whichever record is selected.
 */
export function CollectionScreen({
  label,
  views,
}: {
  label: string
  views: readonly CollectionViewConfig[]
}) {
  const [viewState, setViewState] = useState<Record<string, ViewState>>(() =>
    Object.fromEntries(
      views.map((view) => [
        view.id,
        {
          records: view.records,
          values: cloneValues(view.values),
          saved: cloneValues(view.values),
        },
      ]),
    ),
  )
  const [activeIds, setActiveIds] = useState<Record<string, string>>(() =>
    Object.fromEntries(views.map((view) => [view.id, view.records[0]?.id ?? ""])),
  )
  const [viewId, setViewId] = useState(views[0].id)
  const [query, setQuery] = useState("")
  const [filterValue, setFilterValue] = useState("all")
  const reduceMotion = useReducedMotion()

  const current = viewState[viewId]
  const view = views.find((entry) => entry.id === viewId) ?? views[0]
  const record =
    current.records.find((entry) => entry.id === activeIds[viewId]) ?? current.records[0]
  const values = record ? current.values[record.id] : {}
  const saved = record ? current.saved[record.id] : {}
  const dirty = Boolean(record) && !isSameValues(values, saved)
  const hasDirty = Object.values(viewState).some((entry) =>
    entry.records.some((item) => !isSameValues(entry.values[item.id], entry.saved[item.id])),
  )
  const snapshot: CollectionSnapshot = {
    records: Object.fromEntries(views.map((entry) => [entry.id, viewState[entry.id].records])),
    values: Object.fromEntries(views.map((entry) => [entry.id, viewState[entry.id].values])),
  }

  useEffect(() => {
    if (!hasDirty) return

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ""
    }

    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [hasDirty])

  function save() {
    if (!record) return

    setViewState((state) => ({
      ...state,
      [viewId]: {
        ...state[viewId],
        saved: { ...state[viewId].saved, [record.id]: cloneValues(values) },
      },
    }))
  }

  function discard() {
    if (!record) return

    setViewState((state) => ({
      ...state,
      [viewId]: {
        ...state[viewId],
        values: { ...state[viewId].values, [record.id]: cloneValues(saved) },
      },
    }))
  }

  function add() {
    if (!view.create) return

    const next = view.create(snapshot)
    setViewState((state) => ({
      ...state,
      [viewId]: {
        records: [...state[viewId].records, next.record],
        values: { ...state[viewId].values, [next.record.id]: next.values },
        saved: { ...state[viewId].saved, [next.record.id]: cloneValues(next.values) },
      },
    }))
    setActiveIds((state) => ({ ...state, [viewId]: next.record.id }))
    setQuery("")
    setFilterValue("all")
  }

  function selectView(next: string) {
    setViewId(next)
    setQuery("")
    setFilterValue("all")
  }

  const filterOptions = view.filter ? view.filter.options(snapshot) : []
  const search = query.trim().toLowerCase()
  const visibleRecords = current.records.filter((entry) => {
    const entryValues = current.values[entry.id]
    const haystack = view.searchText ? view.searchText(entryValues) : view.title(entryValues)
    const matchesQuery = search.length === 0 || haystack.toLowerCase().includes(search)
    const matchesFilter =
      !view.filter ||
      filterValue === "all" ||
      asString(entryValues[view.filter.field]) === filterValue

    return matchesQuery && matchesFilter
  })

  if (!record) {
    return (
      <div className="mx-auto flex h-full min-h-0 w-full flex-col lg:overflow-hidden">
        <PageHeader
          title={`No ${view.label.toLowerCase()} yet`}
          description={`Create the first ${view.singular} to start editing.`}
          actions={
            view.create ? (
              <Button type="button" onClick={add}>
                <Plus aria-hidden="true" className="size-4" />
                New {view.singular}
              </Button>
            ) : undefined
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto flex h-full min-h-0 w-full flex-col lg:overflow-hidden">
      <PageHeader
        title={view.title(values) || `Untitled ${view.singular}`}
        description={view.description(record.id, snapshot)}
        badge={contentStateLabel(contentState(record))}
        meta={`Updated by ${record.updatedBy} · ${record.updatedAt}`}
        actions={
          <div className="flex shrink-0 items-center gap-2">
            <Button type="button" variant="ghost" disabled={!dirty} onClick={discard}>
              Discard
            </Button>
            <Button type="button" disabled={!dirty} onClick={save}>
              Save changes
            </Button>
          </div>
        }
      />

      {views.length > 1 ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <ViewTabs
            label={label}
            views={views}
            value={viewId}
            onChange={selectView}
            panelIdPrefix="collection-panel"
          />
          <p className="text-sm text-muted-foreground tabular-nums">
            {views
              .map((entry) => `${viewState[entry.id].records.length} ${entry.label.toLowerCase()}`)
              .join(" · ")}
          </p>
        </div>
      ) : null}

      <div
        role="tabpanel"
        id={`collection-panel-${view.id}`}
        aria-labelledby={views.length > 1 ? `collection-view-${view.id}` : undefined}
        className="mt-6 grid min-h-0 gap-6 lg:flex-1 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-stretch lg:gap-8"
      >
        <div className="lg:sticky lg:top-24">
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id={`collection-search-${view.id}`}
                value={query}
                aria-label={`Search ${view.label.toLowerCase()}`}
                placeholder={`Search ${view.label.toLowerCase()}`}
                className="pl-10"
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            {view.create ? (
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`New ${view.singular}`}
                title={`New ${view.singular}`}
                onClick={add}
              >
                <Plus aria-hidden="true" className="size-4" />
              </Button>
            ) : null}
          </div>

          {view.filter ? (
            <LayoutGroup id="collection-filters">
              <div className="mt-3 flex flex-wrap gap-1.5">
                <FilterPill
                  active={filterValue === "all"}
                  layoutId="collection-filter-pill"
                  reduceMotion={reduceMotion}
                  onClick={() => setFilterValue("all")}
                >
                  All
                </FilterPill>
                {filterOptions.map((option) => (
                  <FilterPill
                    key={option.value}
                    active={filterValue === option.value}
                    layoutId="collection-filter-pill"
                    reduceMotion={reduceMotion}
                    onClick={() => setFilterValue(option.value)}
                  >
                    {option.label}
                  </FilterPill>
                ))}
              </div>
            </LayoutGroup>
          ) : null}

          <AnimatedList
            items={visibleRecords}
            getKey={(entry) => entry.id}
            className="mt-4 flex flex-col gap-1 rounded-3xl bg-muted p-2"
          >
            {(entry) => {
              const state = contentState(entry)
              const extra = view.meta?.(entry.id, snapshot)

              return (
                <RecordRow
                  title={view.title(current.values[entry.id]) || `Untitled ${view.singular}`}
                  meta={extra ? `${contentStateLabel(state)} · ${extra}` : contentStateLabel(state)}
                  state={state}
                  dirty={!isSameValues(current.values[entry.id], current.saved[entry.id])}
                  selected={entry.id === record.id}
                  onSelect={() => setActiveIds((state) => ({ ...state, [viewId]: entry.id }))}
                />
              )
            }}
          </AnimatedList>

          {visibleRecords.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-pretty text-muted-foreground">
              Nothing matches that search.
            </p>
          ) : null}
        </div>

        <div className="min-w-0">
          <FieldGroupForm
            groups={view.groups(snapshot)}
            values={values}
            idPrefix={`${view.id}-${record.id}`}
            onChange={(next) =>
              setViewState((state) => ({
                ...state,
                [viewId]: {
                  ...state[viewId],
                  values: { ...state[viewId].values, [record.id]: next },
                },
              }))
            }
          />
        </div>
      </div>
    </div>
  )
}
