"use client"

import { LayoutGroup, motion, useReducedMotion } from "framer-motion"
import { FilePlus2, Plus, Search, SearchX } from "lucide-react"
import { useEffect, useState } from "react"
import { AnimatedList } from "@/components/shared/animated-list"
import { EmptyState } from "@/components/shared/empty-state"
import { FilterPill } from "@/components/shared/filter-pill"
import { PageHeader } from "@/components/shared/page-header"
import { ViewTabs } from "@/components/shared/view-tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FieldGroupForm } from "@/features/content/field-group-form"
import { createContentRecord, saveContentDraft } from "@/lib/actions/content"
import type { Collection } from "@/lib/api/types"
import {
  contentState,
  contentStateLabel,
  type ContentRecord,
  type ContentState,
} from "@/lib/content-state"
import { asString, cloneValues, isSameValues } from "@/lib/forms"
import type { FieldGroup, FieldOption } from "@/lib/types/fields"
import type { FormValues } from "@/lib/types/forms"
import type { Tone } from "@/lib/tone"
import { toneText } from "@/lib/tone"
import { cn } from "@/lib/utils"

export type CollectionSnapshot = {
  records: Record<string, ContentRecord[]>
  values: Record<string, Record<string, FormValues>>
}

export type CollectionViewConfig = {
  id: string
  /** Wire collection name sent to the API. */
  collection: Collection
  /** Admin path revalidated after a write. */
  path: string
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
  create?: (snapshot: CollectionSnapshot) => {
    record: ContentRecord
    values: FormValues
    slug?: string | null
    kind?: string | null
  }
}

type ViewState = {
  records: ContentRecord[]
  values: Record<string, FormValues>
  saved: Record<string, FormValues>
}

const CONTENT_TONES: Record<ContentState, Tone> = {
  draft: "neutral",
  in_review: "warning",
  published: "success",
  unpublished_changes: "warning",
}

function RecordRow({
  title,
  extra,
  state,
  dirty,
  selected,
  onSelect,
}: {
  title: string
  extra?: string
  state: ContentState
  dirty: boolean
  selected: boolean
  onSelect: () => void
}) {
  const tone = toneText[CONTENT_TONES[state]]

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
          className={cn("size-1.5 shrink-0 rounded-full bg-current", tone)}
        />
        <span className="truncate">
          <span className={tone}>{contentStateLabel(state)}</span>
          {extra ? ` · ${extra}` : null}
        </span>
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
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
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

  async function save() {
    if (!record || pending) return

    setPending(true)
    setError(null)

    const result = await saveContentDraft({
      collection: view.collection,
      id: record.id,
      data: values,
      expectedVersionId: record.draft_version_id,
      path: view.path,
    })

    setPending(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setViewState((state) => ({
      ...state,
      [viewId]: {
        ...state[viewId],
        records: state[viewId].records.map((entry) =>
          entry.id === record.id ? result.data : entry,
        ),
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

  async function add() {
    if (!view.create || pending) return

    const next = view.create(snapshot)

    setPending(true)
    setError(null)

    const result = await createContentRecord({
      collection: view.collection,
      data: next.values,
      slug: next.slug ?? undefined,
      kind: next.kind ?? undefined,
      path: view.path,
    })

    setPending(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    const created = result.data

    setViewState((state) => ({
      ...state,
      [viewId]: {
        records: [...state[viewId].records, created.record],
        values: { ...state[viewId].values, [created.record.id]: created.values },
        saved: { ...state[viewId].saved, [created.record.id]: cloneValues(created.values) },
      },
    }))
    setActiveIds((state) => ({ ...state, [viewId]: created.record.id }))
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
      <div className="mx-auto w-full max-w-3xl">
        <PageHeader
          title={`No ${view.label.toLowerCase()} yet`}
          description={`Create the first ${view.singular} to start editing.`}
        />
        <EmptyState
          icon={FilePlus2}
          tone="info"
          title="This list is empty"
          description="New records will appear here once you create them."
          className="mt-8"
          action={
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

  const recordState = contentState(record)

  return (
    <div className="mx-auto flex h-full min-h-0 w-full flex-col lg:overflow-hidden">
      <PageHeader
        title={view.title(values) || `Untitled ${view.singular}`}
        description={view.description(record.id, snapshot)}
        badge={contentStateLabel(recordState)}
        badgeTone={CONTENT_TONES[recordState]}
        meta={`Updated by ${record.updatedBy} · ${record.updatedAt}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="ghost" disabled={!dirty || pending} onClick={discard}>
              Discard
            </Button>
            <Button type="button" disabled={!dirty || pending} onClick={save}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        }
      />

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-pretty text-destructive"
        >
          {error}
        </p>
      ) : null}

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

      <motion.div
        key={view.id}
        role="tabpanel"
        id={`collection-panel-${view.id}`}
        aria-labelledby={views.length > 1 ? `collection-view-${view.id}` : undefined}
        initial={reduceMotion ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.16, ease: "easeOut" }}
        className="mt-6 grid min-h-0 gap-6 lg:flex-1 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-stretch lg:gap-8"
      >
        <div className="min-w-0 lg:sticky lg:top-24">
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
            className={cn(
              "mt-4 flex flex-col gap-1 rounded-3xl bg-muted p-2",
              visibleRecords.length === 0 && "hidden",
            )}
          >
            {(entry) => {
              const state = contentState(entry)
              const extra = view.meta?.(entry.id, snapshot)

              return (
                <RecordRow
                  title={view.title(current.values[entry.id]) || `Untitled ${view.singular}`}
                  extra={extra}
                  state={state}
                  dirty={!isSameValues(current.values[entry.id], current.saved[entry.id])}
                  selected={entry.id === record.id}
                  onSelect={() => setActiveIds((state) => ({ ...state, [viewId]: entry.id }))}
                />
              )
            }}
          </AnimatedList>

          {visibleRecords.length === 0 ? (
            <EmptyState
              icon={SearchX}
              tone="info"
              title="Nothing matches that search"
              description="Try a different word, or clear the search and filter."
              className="mt-4"
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQuery("")
                    setFilterValue("all")
                  }}
                >
                  Clear search and filter
                </Button>
              }
            />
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
      </motion.div>
    </div>
  )
}
