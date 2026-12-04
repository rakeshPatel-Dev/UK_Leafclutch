"use client"

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion"
import {
  ChevronRight,
  FilePlus2,
  History,
  Loader2,
  MoreHorizontal,
  PanelLeftClose,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  Trash2,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { AnimatedList } from "@/components/shared/animated-list"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { FilterPill } from "@/components/shared/filter-pill"
import { PageHeader } from "@/components/shared/page-header"
import { ViewTabs } from "@/components/shared/view-tabs"
import { useSession } from "@/components/providers/session-provider"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { FieldGroupForm } from "@/features/content/field-group-form"
import { useMediaQuery } from "@/hooks/use-media-query"
import {
  approveLegalPageRecord,
  createContentRecord,
  deleteContentRecord,
  loadContentVersions,
  publishContentRecord,
  rollbackContentRecord,
  saveContentDraft,
  submitContentRecord,
  unpublishContentRecord,
} from "@/lib/actions/content"
import type { Collection, ContentVersionSummary } from "@/lib/api/types"
import {
  CONTENT_STATE_TONES as CONTENT_TONES,
  contentState,
  contentStateLabel,
  type ContentRecord,
  type ContentState,
} from "@/lib/content-state"
import { asString, cloneValues, isSameValues } from "@/lib/forms"
import type { FieldGroup, FieldOption } from "@/lib/types/fields"
import type { FormValues } from "@/lib/types/forms"
import { toneText } from "@/lib/tone"
import { cn } from "@/lib/utils"

const versionDateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
})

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
  /** True when the backend requires a client approval for this version to publish. */
  requiresApproval?: boolean
  /** True when a second Admin must approve the current draft before publishing. */
  requiresLegalApproval?: boolean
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

type Busy =
  "create" | "save" | "submit" | "publish" | "unpublish" | "delete" | "restore" | "approve"

/** Collections the API seeds and never lets the UI create or delete. */
const FIXED_COLLECTIONS = new Set<Collection>(["page-sections", "legal-pages", "site-settings"])

function RecordRow({
  title,
  extra,
  state,
  dirty,
  selected,
  onSelect,
  onDelete,
  layoutId,
}: {
  title: string
  extra?: string
  state: ContentState
  dirty: boolean
  selected: boolean
  onSelect: () => void
  onDelete?: () => void
  layoutId: string
}) {
  const tone = toneText[CONTENT_TONES[state]]
  const reduceMotion = useReducedMotion()

  return (
    <div className="group/record relative">
      <button
        type="button"
        aria-current={selected ? "true" : undefined}
        onClick={onSelect}
        className={cn(
          "relative w-full rounded-2xl px-3 py-2.5 pr-10 text-left transition-colors duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
          !selected && "hover:bg-card/70",
        )}
      >
        {selected ? (
          <motion.span
            aria-hidden="true"
            layoutId={layoutId}
            transition={
              reduceMotion ? { duration: 0 } : { type: "spring", bounce: 0, duration: 0.35 }
            }
            className="absolute inset-0 rounded-2xl bg-card shadow-card ring-1 ring-border/60"
          />
        ) : null}
        <span className="relative z-10 block truncate pr-4 text-[15px] font-medium">{title}</span>
        <span className="relative z-10 mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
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
              className="absolute top-3 right-11 z-10 size-1.5 rounded-full bg-warning"
            />
            <span className="sr-only">Unsaved changes</span>
          </>
        ) : null}
      </button>
      {onDelete ? (
        <button
          type="button"
          aria-label={`Delete ${title}`}
          title="Delete"
          onClick={(event) => {
            event.stopPropagation()
            onDelete()
          }}
          className="absolute top-1/2 right-2 z-20 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground opacity-100 transition-[opacity,background-color,color] outline-none hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/40 lg:opacity-0 lg:group-hover/record:opacity-100"
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </button>
      ) : null}
    </div>
  )
}

/** The saved versions of one record, newest first. Shared by the panel and the dialog. */
function VersionList({
  versions,
  loading,
  error,
  publishedVersionId,
  canRestore,
  pending,
  onRestore,
  reduceMotion,
}: {
  versions: ContentVersionSummary[]
  loading: boolean
  error: string | null
  publishedVersionId: string | null
  canRestore: boolean
  pending: boolean
  onRestore: (versionId: string) => void
  reduceMotion: boolean | null
}) {
  const shouldReduce = reduceMotion ?? false

  if (loading) {
    return (
      <p className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        Loading versions…
      </p>
    )
  }

  if (error) {
    return (
      <p
        role="alert"
        className="rounded-2xl bg-destructive/10 px-3 py-2.5 text-sm text-pretty text-destructive"
      >
        {error}
      </p>
    )
  }

  if (versions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
        <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <History aria-hidden="true" className="size-4" />
        </span>
        <p className="text-sm font-medium">No saved versions yet</p>
        <p className="text-sm text-pretty text-muted-foreground">
          Saving a draft creates the first version.
        </p>
      </div>
    )
  }

  return (
    <ol className="relative flex flex-col">
      <span aria-hidden="true" className="absolute top-4 bottom-4 left-[9px] w-px bg-border" />
      <AnimatePresence initial={false}>
        {versions.map((version) => {
          const isLive = version.id === publishedVersionId

          return (
            <motion.li
              key={version.id}
              layout={!shouldReduce}
              initial={shouldReduce ? false : { opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={shouldReduce ? undefined : { opacity: 0, x: -4 }}
              transition={{
                duration: shouldReduce ? 0 : 0.18,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative flex items-start gap-3 rounded-2xl py-2.5 pr-2 pl-8 transition-colors hover:bg-muted/50"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-[15px] left-[4px] size-2.5 rounded-full ring-4 ring-card",
                  isLive ? "bg-success" : "bg-muted-foreground/30",
                )}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold">Version {version.version_number}</p>
                  {isLive ? (
                    <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                      Live
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">
                  {version.created_by?.name ?? "Unknown"} ·{" "}
                  {versionDateFormat.format(new Date(version.created_at))}
                </p>
              </div>
              {canRestore && !isLive ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  disabled={pending}
                  onClick={() => onRestore(version.id)}
                >
                  <RotateCcw aria-hidden="true" className="size-3.5" />
                  Restore
                </Button>
              ) : null}
            </motion.li>
          )
        })}
      </AnimatePresence>
    </ol>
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
  showList = true,
}: {
  label: string
  views: readonly CollectionViewConfig[]
  /** False on a dedicated editor route, where the record is chosen by the URL. */
  showList?: boolean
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
  const [busy, setBusy] = useState<Busy | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirmUnpublish, setConfirmUnpublish] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyPanelOpen, setHistoryPanelOpen] = useState<boolean | null>(null)
  const [versions, setVersions] = useState<ContentVersionSummary[]>([])
  const [versionsError, setVersionsError] = useState<string | null>(null)
  const [loadingVersions, setLoadingVersions] = useState(false)
  const [loadedHistoryKey, setLoadedHistoryKey] = useState<string | null>(null)
  const reduceMotion = useReducedMotion()
  const wide = useMediaQuery("(min-width: 1400px)")
  const router = useRouter()
  const { role } = useSession()
  const isAdmin = role === "admin"
  const pending = busy !== null
  const historyPanelVisible = !showList && (historyPanelOpen ?? wide)

  const current = viewState[viewId]
  const view = views.find((entry) => entry.id === viewId) ?? views[0]
  const record =
    current.records.find((entry) => entry.id === activeIds[viewId]) ?? current.records[0]
  const recordId = record?.id
  const historyKey = record
    ? `${record.id}:${record.draft_version_id}:${record.published_version_id}`
    : ""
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

  // The dedicated editor keeps history in its left panel, so it reloads when a
  // pointer changes (save, publish, restore) instead of waiting for a click.
  useEffect(() => {
    if (showList || !recordId) return

    const key = historyKey
    let cancelled = false

    void loadContentVersions({ collection: view.collection, id: recordId }).then((result) => {
      if (cancelled) return

      setLoadingVersions(false)
      setLoadedHistoryKey(key)
      setVersionsError(null)

      if (!result.ok) {
        setVersions([])
        setVersionsError(result.message)
        return
      }

      setVersions(result.data)
    })

    return () => {
      cancelled = true
    }
  }, [showList, view.collection, recordId, historyKey])

  async function persistDraft(): Promise<ContentRecord | null> {
    if (!record) return null

    const result = await saveContentDraft({
      collection: view.collection,
      id: record.id,
      data: values,
      expectedVersionId: record.draft_version_id,
      path: view.path,
    })

    if (!result.ok) {
      setError(result.message)
      return null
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

    return result.data
  }

  async function save() {
    if (!record || pending) return

    setBusy("save")
    setError(null)
    await persistDraft()
    setBusy(null)
  }

  function replaceRecord(next: ContentRecord) {
    setViewState((state) => ({
      ...state,
      [viewId]: {
        ...state[viewId],
        records: state[viewId].records.map((entry) => (entry.id === next.id ? next : entry)),
      },
    }))
  }

  async function submitForReview() {
    if (!record || pending) return

    setBusy("submit")
    setError(null)

    if (dirty && !(await persistDraft())) {
      setBusy(null)
      return
    }

    const result = await submitContentRecord({
      collection: view.collection,
      id: record.id,
      path: view.path,
    })

    setBusy(null)

    if (!result.ok) {
      setError(result.message)
      return
    }

    replaceRecord(result.data)
  }

  async function publish() {
    if (!record || pending) return

    setBusy("publish")
    setError(null)

    if (dirty && !(await persistDraft())) {
      setBusy(null)
      return
    }

    const result = await publishContentRecord({
      collection: view.collection,
      id: record.id,
      path: view.path,
    })

    setBusy(null)

    if (!result.ok) {
      setError(result.message)
      return
    }

    replaceRecord(result.data)
  }

  async function unpublish() {
    if (!record || pending) return

    setBusy("unpublish")
    setError(null)

    const result = await unpublishContentRecord({
      collection: view.collection,
      id: record.id,
      path: view.path,
    })

    setBusy(null)
    setConfirmUnpublish(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    const { record: next, values: nextValues } = result.data

    setViewState((state) => ({
      ...state,
      [viewId]: {
        ...state[viewId],
        records: state[viewId].records.map((entry) => (entry.id === next.id ? next : entry)),
        values: { ...state[viewId].values, [next.id]: nextValues },
        saved: { ...state[viewId].saved, [next.id]: cloneValues(nextValues) },
      },
    }))
  }

  async function remove() {
    if (!record || pending) return

    setBusy("delete")
    setError(null)

    const removedId = record.id
    const result = await deleteContentRecord({
      collection: view.collection,
      id: removedId,
      path: view.path,
    })

    setBusy(null)
    setConfirmDelete(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    if (!showList) {
      router.push(view.path)
      return
    }

    setViewState((state) => {
      const entry = state[viewId]
      const values = { ...entry.values }
      const saved = { ...entry.saved }
      delete values[removedId]
      delete saved[removedId]

      return {
        ...state,
        [viewId]: {
          records: entry.records.filter((item) => item.id !== removedId),
          values,
          saved,
        },
      }
    })
  }

  async function loadHistory() {
    if (!record) return

    setVersionsError(null)
    setLoadingVersions(true)

    const result = await loadContentVersions({ collection: view.collection, id: record.id })

    setLoadingVersions(false)
    setLoadedHistoryKey(historyKey)

    if (!result.ok) {
      setVersions([])
      setVersionsError(result.message)
      return
    }

    setVersions(result.data)
  }

  function openHistory() {
    if (!record) return

    setHistoryOpen(true)
    void loadHistory()
  }

  async function restore(versionId: string) {
    if (!record || pending) return

    setBusy("restore")
    setVersionsError(null)

    const result = await rollbackContentRecord({
      collection: view.collection,
      id: record.id,
      versionId,
      path: view.path,
    })

    setBusy(null)

    if (!result.ok) {
      setVersionsError(result.message)
      return
    }

    const { record: next, values: nextValues } = result.data

    replaceRecord(next)
    setViewState((state) => ({
      ...state,
      [viewId]: {
        ...state[viewId],
        values: { ...state[viewId].values, [next.id]: nextValues },
        saved: { ...state[viewId].saved, [next.id]: cloneValues(nextValues) },
      },
    }))
    if (showList) setHistoryOpen(false)
  }

  async function approve() {
    if (!record || pending) return

    setBusy("approve")
    setError(null)

    let current = record
    if (dirty) {
      const persisted = await persistDraft()

      if (!persisted) {
        setBusy(null)
        return
      }

      current = persisted
    }

    if (!current.draft_version_id) {
      setBusy(null)
      setError("Save a draft before asking for approval.")
      return
    }

    const result = await approveLegalPageRecord({
      id: current.id,
      versionId: current.draft_version_id,
      path: view.path,
    })

    setBusy(null)

    if (!result.ok) {
      setError(result.message)
      return
    }

    const { record: next, values: nextValues } = result.data

    replaceRecord(next)
    setViewState((state) => ({
      ...state,
      [viewId]: {
        ...state[viewId],
        values: { ...state[viewId].values, [next.id]: nextValues },
        saved: { ...state[viewId].saved, [next.id]: cloneValues(nextValues) },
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

    setBusy("create")
    setError(null)

    const result = await createContentRecord({
      collection: view.collection,
      data: next.values,
      slug: next.slug ?? undefined,
      kind: next.kind ?? undefined,
      path: view.path,
    })

    setBusy(null)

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
  const historyLoading = loadingVersions || (!showList && loadedHistoryKey !== historyKey)
  const canSubmit = recordState !== "published" && record.draft_state !== "in_review"
  const canPublish = isAdmin && recordState !== "published"
  const canUnpublish = isAdmin && record.published_version_id !== null
  const canDelete =
    isAdmin && !FIXED_COLLECTIONS.has(view.collection) && record.published_version_id === null
  const showMore = canUnpublish || canDelete
  const approvalBlocked =
    Boolean(view.requiresApproval) && recordState !== "published" && !record.approval?.active
  const canApprove =
    isAdmin &&
    Boolean(view.requiresLegalApproval) &&
    recordState !== "published" &&
    record.draft_version_id !== null

  return (
    <div
      className={cn(
        "flex w-full flex-col",
        showList
          ? "lg:h-full lg:min-h-0 lg:overflow-hidden"
          : "min-[1400px]:h-full min-[1400px]:min-h-0 min-[1400px]:overflow-hidden",
      )}
    >
      <PageHeader
        title={view.title(values) || `Untitled ${view.singular}`}
        description={view.description(record.id, snapshot)}
        badge={contentStateLabel(recordState)}
        badgeTone={CONTENT_TONES[recordState]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="ghost" disabled={!dirty || pending} onClick={discard}>
              Discard
            </Button>
            <Button type="button" disabled={!dirty || pending} onClick={save}>
              {busy === "save" ? "Saving…" : "Save changes"}
            </Button>
            {canSubmit ? (
              <Button type="button" variant="warning" disabled={pending} onClick={submitForReview}>
                {busy === "submit" ? "Submitting…" : "Submit for review"}
              </Button>
            ) : null}
            {canPublish ? (
              <Button
                type="button"
                variant="success"
                disabled={pending || approvalBlocked}
                title={approvalBlocked ? "A client approval is required first" : undefined}
                onClick={publish}
              >
                {busy === "publish" ? "Publishing…" : "Publish"}
              </Button>
            ) : null}
            {canApprove ? (
              <Button type="button" variant="info" disabled={pending} onClick={approve}>
                {busy === "approve" ? "Approving…" : "Approve draft"}
              </Button>
            ) : null}
            {showMore ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      disabled={pending}
                      aria-label="More actions"
                      className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
                    >
                      <MoreHorizontal aria-hidden="true" className="size-4" />
                      <span className="hidden sm:inline">More</span>
                    </button>
                  }
                />
                <DropdownMenuContent align="end">
                  <DropdownMenuGroup>
                    {canUnpublish ? (
                      <DropdownMenuItem
                        variant="destructive"
                        disabled={pending || dirty}
                        onClick={() => setConfirmUnpublish(true)}
                      >
                        Unpublish
                      </DropdownMenuItem>
                    ) : null}
                    {canDelete ? (
                      <DropdownMenuItem
                        variant="destructive"
                        disabled={pending || dirty}
                        onClick={() => setConfirmDelete(true)}
                      >
                        Delete
                      </DropdownMenuItem>
                    ) : null}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        }
        footer={
          <Button
            type="button"
            variant="link"
            size="sm"
            disabled={pending}
            aria-haspopup={showList ? "dialog" : undefined}
            aria-expanded={showList ? undefined : historyPanelVisible}
            onClick={showList ? openHistory : () => setHistoryPanelOpen(!historyPanelVisible)}
            className="group/updated h-auto gap-1 p-0 text-sm font-normal text-muted-foreground hover:text-foreground hover:no-underline"
          >
            Updated by {record.updatedBy} · {record.updatedAt}
            <span className="sr-only">
              . {showList || !historyPanelVisible ? "Show version history" : "Hide version history"}
            </span>
            <ChevronRight
              aria-hidden="true"
              className={cn(
                "size-4 transition-[opacity,transform] duration-200 sm:opacity-0 sm:group-hover/updated:opacity-100 sm:group-focus-visible/updated:opacity-100",
                !showList && historyPanelVisible && "rotate-90 opacity-100",
              )}
            />
          </Button>
        }
      />

      {approvalBlocked ? (
        <p className="mt-4 rounded-2xl bg-warning/10 px-4 py-3 text-sm text-pretty text-warning">
          This version needs an active client approval before it can be published.
        </p>
      ) : null}

      {view.requiresLegalApproval ? (
        <p className="mt-4 rounded-2xl bg-muted/60 px-4 py-3 text-sm text-pretty text-muted-foreground">
          A legal page needs a second Admin to approve the current draft before it can be published.
          Approval creates a new version, so approve again after further edits.
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-pretty text-destructive"
        >
          {error}
        </p>
      ) : null}

      {views.length > 1 ? (
        <div className="mt-6">
          <ViewTabs
            label={label}
            views={views}
            value={viewId}
            onChange={selectView}
            panelIdPrefix="collection-panel"
            counts={Object.fromEntries(
              views.map((entry) => [entry.id, viewState[entry.id].records.length]),
            )}
          />
        </div>
      ) : null}

      <motion.div
        key={view.id}
        role="tabpanel"
        id={`collection-panel-${view.id}`}
        aria-labelledby={views.length > 1 ? `view-tab-${view.id}` : undefined}
        initial={reduceMotion ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.16, ease: "easeOut" }}
        className={cn(
          "mt-6 grid min-h-0 gap-6",
          showList
            ? "lg:flex-1 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-stretch lg:gap-8"
            : historyPanelVisible
              ? "min-[1400px]:flex-1 min-[1400px]:grid-cols-[300px_minmax(0,1fr)] min-[1400px]:items-stretch min-[1400px]:gap-8"
              : "min-[1400px]:flex-1",
        )}
      >
        {showList ? (
          <div className="min-w-0 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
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
                "mt-4 flex flex-col gap-1 rounded-3xl border border-border/60 bg-muted p-2 shadow-sm",
                visibleRecords.length === 0 && "hidden",
              )}
            >
              {(entry) => {
                const state = contentState(entry)
                const extra = view.meta?.(entry.id, snapshot)
                const deletable =
                  isAdmin &&
                  !FIXED_COLLECTIONS.has(view.collection) &&
                  entry.published_version_id === null

                return (
                  <RecordRow
                    title={view.title(current.values[entry.id]) || `Untitled ${view.singular}`}
                    extra={extra}
                    state={state}
                    dirty={!isSameValues(current.values[entry.id], current.saved[entry.id])}
                    selected={entry.id === record.id}
                    onSelect={() => setActiveIds((state) => ({ ...state, [viewId]: entry.id }))}
                    onDelete={
                      deletable
                        ? () => {
                            setActiveIds((state) => ({ ...state, [viewId]: entry.id }))
                            setConfirmDelete(true)
                          }
                        : undefined
                    }
                    layoutId={`collection-record-active-${view.id}`}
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
        ) : historyPanelVisible ? (
          <aside
            aria-label="Version history"
            className="order-1 flex min-h-0 flex-col overflow-hidden rounded-3xl border border-border/60 bg-card shadow-card min-[1400px]:h-full"
          >
            <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2.5 text-base font-semibold">
                  <span className="flex size-8 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <History aria-hidden="true" className="size-4" />
                  </span>
                  Version history
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {historyLoading
                    ? "Loading versions…"
                    : `${versions.length} ${versions.length === 1 ? "saved version" : "saved versions"}`}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Refresh history"
                  title="Refresh history"
                  disabled={historyLoading}
                  onClick={() => void loadHistory()}
                >
                  <RefreshCw
                    aria-hidden="true"
                    className={cn("size-4", historyLoading && "animate-spin")}
                  />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Hide version history"
                  title="Hide version history"
                  onClick={() => setHistoryPanelOpen(false)}
                >
                  <PanelLeftClose aria-hidden="true" className="size-4" />
                </Button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-2">
              <VersionList
                versions={versions}
                loading={historyLoading}
                error={versionsError}
                publishedVersionId={record.published_version_id}
                canRestore={isAdmin}
                pending={pending}
                onRestore={restore}
                reduceMotion={reduceMotion}
              />
            </div>

            <p className="mx-4 mb-4 rounded-2xl bg-muted/50 px-4 py-3 text-sm text-pretty text-muted-foreground">
              Restoring republishes that version and keeps the history.
            </p>
          </aside>
        ) : null}

        <div
          className={cn(
            "min-w-0",
            showList
              ? "min-h-0"
              : cn(
                  "min-h-0",
                  historyPanelVisible ? "order-2 min-[1400px]:overflow-hidden" : "order-1",
                ),
          )}
        >
          <motion.div
            key={record.id}
            initial={reduceMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.16, ease: "easeOut" }}
            className={cn("min-h-0", showList ? "lg:h-full" : "min-[1400px]:h-full")}
          >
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
          </motion.div>
        </div>
      </motion.div>

      <Dialog open={confirmUnpublish} onOpenChange={setConfirmUnpublish}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Unpublish this {view.singular}?</DialogTitle>
            <DialogDescription>
              It leaves the public site until you publish it again. A draft copy is kept.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => setConfirmUnpublish(false)}
            >
              Cancel
            </Button>
            <Button type="button" variant="destructive" disabled={pending} onClick={unpublish}>
              {busy === "unpublish" ? "Unpublishing…" : "Unpublish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete this ${view.singular}?`}
        description="It is removed from the admin and cannot be recovered. Publish state and version history go with it."
        confirmLabel="Delete"
        pendingLabel="Deleting…"
        pending={busy === "delete"}
        onConfirm={remove}
      />

      {showList ? (
        <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Version history</DialogTitle>
              <DialogDescription>
                Every saved version, newest first. Restoring republishes that version and keeps the
                history.
              </DialogDescription>
            </DialogHeader>

            <div className="max-h-[min(60vh,26rem)] overflow-y-auto p-1">
              <VersionList
                versions={versions}
                loading={historyLoading}
                error={versionsError}
                publishedVersionId={record.published_version_id}
                canRestore={isAdmin}
                pending={pending}
                onRestore={restore}
                reduceMotion={reduceMotion}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setHistoryOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  )
}
