"use client"

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import {
  Clock,
  Download,
  GripVertical,
  Mail,
  Save,
  Send,
  StickyNote,
  Trash2,
  Undo2,
  X,
} from "lucide-react"
import { useRef, useState } from "react"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { DatePicker } from "@/components/shared/date-picker"
import { EmptyState } from "@/components/shared/empty-state"
import { InlineAlert } from "@/components/shared/inline-alert"
import { PageHeader } from "@/components/shared/page-header"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { SearchInput } from "@/components/shared/search-input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { useActionToast } from "@/hooks/use-action-toast"
import {
  addEnquiryNoteAction,
  loadEnquiryPage,
  removeEnquiry,
  saveEnquiry,
} from "@/lib/actions/enquiries"
import type { EnquiryDetail, EnquiryStatus } from "@/lib/api/types"
import type { Tone } from "@/lib/tone"
import { toneText } from "@/lib/tone"
import { formatDateTime, formatUpdated, timeOptions } from "@/lib/time"
import { cn } from "@/lib/utils"

const STATUSES: readonly EnquiryStatus[] = ["New", "In progress", "Closed"]

const STATUS_TONES: Record<EnquiryStatus, Tone> = {
  New: "warning",
  "In progress": "info",
  Closed: "neutral",
}

const STATUS_HINTS: Record<EnquiryStatus, string> = {
  New: "Waiting to be picked up",
  "In progress": "Being handled",
  Closed: "Finished",
}

function toLocalInput(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 16) : ""
}

type Draft = { status: EnquiryStatus; first_replied_at: string }

function toDraft(record: EnquiryDetail): Draft {
  return {
    status: record.status,
    first_replied_at: toLocalInput(record.first_replied_at),
  }
}

function EnquiryCardBody({
  record,
  onOpen,
  overlay = false,
}: {
  record: EnquiryDetail
  onOpen: () => void
  overlay?: boolean
}) {
  const notes = record.notes?.length ?? 0

  return (
    <button
      type="button"
      onClick={onOpen}
      className="block w-full cursor-pointer p-4 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
    >
      <span className={cn("flex items-start gap-3", !overlay && "pr-20")}>
        <PersonAvatar name={record.name} size="lg" className="mt-0.5" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold">{record.name}</span>
          <span className="mt-0.5 block truncate text-sm text-muted-foreground">
            {record.company ?? record.email}
          </span>
        </span>
      </span>

      <span className="mt-3 line-clamp-3 block text-sm text-pretty text-muted-foreground">
        {record.message}
      </span>

      <span className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="inline-flex items-center gap-1 text-info">
          <Clock aria-hidden="true" className="size-3.5" />
          <span className="text-muted-foreground">{formatUpdated(record.created_at)}</span>
        </span>
        <span className="inline-flex min-w-0 items-center gap-1 text-violet">
          <Mail aria-hidden="true" className="size-3.5" />
          <span className="truncate text-muted-foreground">{record.email}</span>
        </span>
      </span>

      <span className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/60 pt-3 text-xs">
        <span className="truncate text-muted-foreground">{record.service_label}</span>
        <span
          className={cn(
            "inline-flex items-center gap-1",
            notes > 0 ? "text-warning" : "text-muted-foreground",
          )}
        >
          <StickyNote aria-hidden="true" className="size-3.5" />
          <span className="text-muted-foreground">{notes === 1 ? "1 note" : `${notes} notes`}</span>
        </span>
        <span
          className={cn(
            "ml-auto whitespace-nowrap",
            record.first_replied_at ? "text-success" : "text-warning",
          )}
        >
          {record.first_replied_at
            ? `Replied ${formatUpdated(record.first_replied_at)}`
            : "Not replied"}
        </span>
      </span>
    </button>
  )
}

function EnquiryCard({
  record,
  pending,
  reduceMotion,
  onOpen,
  onDelete,
}: {
  record: EnquiryDetail
  pending: boolean
  reduceMotion: boolean
  onOpen: (id: string) => void
  onDelete: (id: string) => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: record.id,
    disabled: pending,
  })

  return (
    <div ref={setNodeRef} className={cn(isDragging && "opacity-40")} {...listeners}>
      <motion.article
        layout={!reduceMotion}
        initial={reduceMotion ? false : { opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
        transition={{
          duration: reduceMotion ? 0.12 : 0.2,
          ease: reduceMotion ? "easeOut" : [0.16, 1, 0.3, 1],
        }}
        className="group/card relative overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border/60 transition-shadow hover:shadow-card"
      >
        <EnquiryCardBody record={record} onOpen={() => onOpen(record.id)} />

        <div className="absolute top-2 right-2 flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete enquiry from ${record.name}`}
            title="Delete"
            disabled={pending}
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 lg:opacity-0 lg:group-hover/card:opacity-100"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => onDelete(record.id)}
          >
            <Trash2 aria-hidden="true" className="size-4" />
          </Button>
          <button
            ref={setActivatorNodeRef}
            type="button"
            {...attributes}
            disabled={pending}
            aria-label={`Drag ${record.name} to another status`}
            title="Drag to change status"
            className="grid size-8 cursor-grab touch-none place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <GripVertical aria-hidden="true" className="size-4" />
          </button>
        </div>
      </motion.article>
    </div>
  )
}

function EnquiryColumn({
  status,
  records,
  pending,
  reduceMotion,
  onOpen,
  onDelete,
}: {
  status: EnquiryStatus
  records: EnquiryDetail[]
  pending: boolean
  reduceMotion: boolean
  onOpen: (id: string) => void
  onDelete: (id: string) => void
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column:${status}`,
    data: { status },
  })

  return (
    <section
      aria-label={status}
      className="flex min-h-[22rem] flex-col rounded-3xl border border-border/60 bg-card/60 p-2.5"
    >
      <header className="flex items-center justify-between gap-2 px-2 py-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={cn("size-2.5 rounded-full bg-current", toneText[STATUS_TONES[status]])}
          />
          <h2 className="text-[15px] font-semibold">{status}</h2>
        </div>
        <span className="rounded-full bg-card px-2.5 py-0.5 text-sm text-muted-foreground tabular-nums shadow-sm">
          {records.length}
        </span>
      </header>
      <p className="-mt-1 px-2 pb-2 text-xs text-muted-foreground">{STATUS_HINTS[status]}</p>

      <div
        ref={setNodeRef}
        className={cn(
          "flex flex-1 flex-col gap-2 rounded-2xl p-1 transition-colors",
          isOver && "bg-primary/5 ring-2 ring-primary/25",
        )}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {records.map((record) => (
            <EnquiryCard
              key={record.id}
              record={record}
              pending={pending}
              reduceMotion={reduceMotion}
              onOpen={onOpen}
              onDelete={onDelete}
            />
          ))}
        </AnimatePresence>

        {records.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border/70 px-4 py-10 text-center text-sm text-muted-foreground">
            {isOver ? "Drop here" : "No enquiries"}
          </p>
        ) : null}
      </div>
    </section>
  )
}

export function EnquiriesScreen({
  initialRecords,
  initialCursor,
}: {
  initialRecords: EnquiryDetail[]
  initialCursor: string | null
}) {
  const [records, setRecords] = useState<EnquiryDetail[]>(initialRecords)
  const [cursor, setCursor] = useState<string | null>(initialCursor)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(initialRecords.map((record) => [record.id, toDraft(record)])),
  )
  const [saved, setSaved] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(initialRecords.map((record) => [record.id, toDraft(record)])),
  )
  const [query, setQuery] = useState("")
  const [fromDate, setFromDate] = useState("")
  const [toDate, setToDate] = useState("")
  const [noteDraft, setNoteDraft] = useState("")
  const [pending, setPending] = useState(false)
  const { trackResult } = useActionToast()
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const moveInFlight = useRef(false)
  const searchTimer = useRef<number | null>(null)
  const requestId = useRef(0)
  const reduceMotion = useReducedMotion() ?? false
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor),
  )

  const active = records.find((record) => record.id === activeId)
  const draft = active ? drafts[active.id] : undefined
  const [repliedDate = "", repliedTime = ""] = (draft?.first_replied_at ?? "")
    .slice(0, 16)
    .split("T")
  const dirty =
    Boolean(active) &&
    (draft?.status !== saved[active?.id ?? ""]?.status ||
      draft?.first_replied_at !== saved[active?.id ?? ""]?.first_replied_at)
  const dragging = records.find((record) => record.id === draggingId)
  const filtersActive = query.trim().length > 0 || fromDate.length > 0 || toDate.length > 0

  /** Replace the board with the first page for the current filters. */
  async function reload(next: { q: string; from: string; to: string }) {
    const id = ++requestId.current
    setRefreshing(true)
    setLoadError(null)

    const result = await loadEnquiryPage({
      q: next.q.trim() || undefined,
      from: next.from || undefined,
      to: next.to || undefined,
      cursor: null,
    })

    if (id !== requestId.current) return

    setRefreshing(false)

    if (!result.ok) {
      setLoadError(result.message)
      return
    }

    const items = result.data.items
    setRecords(items)
    setCursor(result.data.nextCursor)
    setDrafts(Object.fromEntries(items.map((record) => [record.id, toDraft(record)])))
    setSaved(Object.fromEntries(items.map((record) => [record.id, toDraft(record)])))
    setActiveId((current) =>
      current && items.some((record) => record.id === current) ? current : null,
    )
  }

  function changeQuery(value: string) {
    setQuery(value)

    if (searchTimer.current) window.clearTimeout(searchTimer.current)
    searchTimer.current = window.setTimeout(() => {
      void reload({ q: value, from: fromDate, to: toDate })
    }, 250)
  }

  function changeFromDate(value: string) {
    setFromDate(value)
    void reload({ q: query, from: value, to: toDate })
  }

  function changeToDate(value: string) {
    setToDate(value)
    void reload({ q: query, from: fromDate, to: value })
  }

  async function loadMore() {
    if (!cursor || loadingMore || refreshing) return

    const id = requestId.current
    setLoadingMore(true)
    setLoadError(null)

    const result = await loadEnquiryPage({
      q: query.trim() || undefined,
      from: fromDate || undefined,
      to: toDate || undefined,
      cursor,
    })

    setLoadingMore(false)

    if (id !== requestId.current) return

    if (!result.ok) {
      setLoadError(result.message)
      return
    }

    const items = result.data.items
    const nextDrafts = Object.fromEntries(items.map((record) => [record.id, toDraft(record)]))
    setRecords((current) => {
      const seen = new Set(current.map((record) => record.id))
      return [...current, ...items.filter((record) => !seen.has(record.id))]
    })
    setDrafts((current) => ({ ...nextDrafts, ...current }))
    setSaved((current) => ({ ...nextDrafts, ...current }))
    setCursor(result.data.nextCursor)
  }

  function open(id: string) {
    setActiveId(id)
    setNoteDraft("")
  }

  function clearFilters() {
    if (searchTimer.current) window.clearTimeout(searchTimer.current)
    setQuery("")
    setFromDate("")
    setToDate("")
    void reload({ q: "", from: "", to: "" })
  }

  async function save() {
    if (!active || !draft || pending) return

    setPending(true)

    const result = await trackResult(
      saveEnquiry({
        id: active.id,
        patch: {
          status: draft.status,
          first_replied_at: draft.first_replied_at
            ? new Date(draft.first_replied_at).toISOString()
            : null,
        },
        path: "/enquiries",
      }),
      {
        pending: `Saving enquiry from ${active.name}…`,
        success: `Enquiry from ${active.name} saved`,
      },
    )

    setPending(false)

    if (!result.ok) return

    setRecords((current) =>
      current.map((record) => (record.id === result.data.id ? result.data : record)),
    )
    setSaved((current) => ({ ...current, [active.id]: { ...draft } }))
  }

  function discard() {
    if (!active) return
    setDrafts((current) => ({ ...current, [active.id]: { ...saved[active.id] } }))
  }

  async function remove() {
    if (!deleteTarget || pending) return

    setPending(true)

    const removedId = deleteTarget
    const removedName = records.find((record) => record.id === removedId)?.name ?? "Enquiry"
    const result = await trackResult(removeEnquiry({ id: removedId, path: "/enquiries" }), {
      pending: `Deleting enquiry from ${removedName}…`,
      success: `Enquiry from ${removedName} deleted`,
    })

    setPending(false)
    setDeleteTarget(null)

    if (!result.ok) return

    setRecords((current) => current.filter((record) => record.id !== removedId))
    if (active?.id === removedId) setActiveId(null)
  }

  async function addNote() {
    if (!active || noteDraft.trim().length === 0 || pending) return

    setPending(true)

    const result = await trackResult(
      addEnquiryNoteAction({
        id: active.id,
        body: noteDraft.trim(),
        path: "/enquiries",
      }),
      { pending: `Adding note to ${active.name}…`, success: `Note added to ${active.name}` },
    )

    setPending(false)

    if (!result.ok) return

    setRecords((current) =>
      current.map((record) =>
        record.id === active.id
          ? { ...record, notes: [...(record.notes ?? []), result.data] }
          : record,
      ),
    )
    setNoteDraft("")
  }

  /** Move a card between columns, rolling the status back if the API rejects it. */
  async function changeStatus(id: string, status: EnquiryStatus) {
    if (pending || moveInFlight.current) return

    const record = records.find((entry) => entry.id === id)
    if (!record || record.status === status) return

    moveInFlight.current = true
    const previousStatus = record.status

    setRecords((current) =>
      current.map((entry) => (entry.id === id ? { ...entry, status } : entry)),
    )
    setDrafts((current) => ({ ...current, [id]: { ...current[id], status } }))
    setSaved((current) => ({ ...current, [id]: { ...current[id], status } }))
    setPending(true)

    const result = await trackResult(saveEnquiry({ id, patch: { status }, path: "/enquiries" }), {
      pending: `Moving ${record.name}…`,
      success: `${record.name} moved to ${status}`,
    })

    setPending(false)
    moveInFlight.current = false

    if (!result.ok) {
      setRecords((current) =>
        current.map((entry) => (entry.id === id ? { ...entry, status: previousStatus } : entry)),
      )
      setDrafts((current) => ({
        ...current,
        [id]: { ...current[id], status: previousStatus },
      }))
      setSaved((current) => ({
        ...current,
        [id]: { ...current[id], status: previousStatus },
      }))
      return
    }

    setRecords((current) =>
      current.map((entry) => (entry.id === result.data.id ? result.data : entry)),
    )
  }

  function handleDragStart(event: DragStartEvent) {
    setDraggingId(String(event.active.id))
  }

  function handleDragCancel() {
    setDraggingId(null)
  }

  function handleDragEnd(event: DragEndEvent) {
    setDraggingId(null)

    const { active: dragged, over } = event
    if (!over) return

    const status = over.data.current?.status as EnquiryStatus | undefined
    if (!status || !STATUSES.includes(status)) return

    void changeStatus(String(dragged.id), status)
  }

  const exportParams = new URLSearchParams()

  if (query.trim()) exportParams.set("q", query.trim())
  if (fromDate) exportParams.set("from", fromDate)
  if (toDate) exportParams.set("to", toDate)

  return (
    <div className="mx-auto flex w-full flex-col">
      <PageHeader
        title="Enquiries"
        description="Messages from the public site. Drag a card to change its status, or open it to reply."
        actions={
          <Button
            type="button"
            variant="outline"
            nativeButton={false}
            render={
              <a
                href={`/api/admin/enquiries/export${exportParams.size > 0 ? `?${exportParams.toString()}` : ""}`}
                download
              />
            }
          >
            <Download aria-hidden="true" className="size-4" />
            Export CSV
          </Button>
        }
      />

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <SearchInput
          value={query}
          label="Search enquiries"
          placeholder="Search name, email or company"
          className="max-w-xs min-w-0"
          onChange={changeQuery}
        />
        <DatePicker
          value={fromDate}
          max={toDate || undefined}
          aria-label="Received from"
          title="Received from"
          className="w-[150px]"
          onChange={changeFromDate}
        />
        <DatePicker
          value={toDate}
          min={fromDate || undefined}
          aria-label="Received to"
          title="Received to"
          className="w-[150px]"
          onChange={changeToDate}
        />
        {filtersActive ? (
          <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
            <X aria-hidden="true" className="size-4" />
            Clear filters
          </Button>
        ) : null}
      </div>

      {loadError ? <InlineAlert className="mt-4">{loadError}</InlineAlert> : null}

      {records.length === 0 ? (
        filtersActive ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/60 px-4 py-3">
            <p className="text-sm text-pretty text-muted-foreground">
              No enquiries match these filters.
            </p>
            <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
              <X aria-hidden="true" className="size-4" />
              Clear filters
            </Button>
          </div>
        ) : (
          <EmptyState
            icon={Mail}
            tone="info"
            title="No enquiries yet"
            description="Messages sent through the public contact form appear here."
            className="mt-6"
          />
        )
      ) : (
        <>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragCancel={handleDragCancel}
            onDragEnd={handleDragEnd}
          >
            <div
              aria-busy={refreshing}
              className={cn(
                "mt-6 grid auto-cols-[minmax(19rem,1fr)] grid-flow-col items-start gap-4 overflow-x-auto pb-2 transition-opacity lg:auto-cols-auto lg:grid-flow-row lg:grid-cols-3 lg:overflow-visible",
                refreshing && "opacity-60",
              )}
            >
              {STATUSES.map((status) => (
                <EnquiryColumn
                  key={status}
                  status={status}
                  records={records.filter((record) => record.status === status)}
                  pending={pending || refreshing}
                  reduceMotion={reduceMotion}
                  onOpen={open}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>

            <DragOverlay
              dropAnimation={
                reduceMotion ? null : { duration: 180, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
              }
            >
              {dragging ? (
                <article className="relative rotate-2 overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-border">
                  <EnquiryCardBody record={dragging} onOpen={() => {}} overlay />
                </article>
              ) : null}
            </DragOverlay>
          </DndContext>

          {cursor ? (
            <div className="mt-2 flex justify-center">
              <Button
                type="button"
                variant="outline"
                disabled={loadingMore || refreshing}
                onClick={loadMore}
              >
                {loadingMore ? "Loading…" : "Load more enquiries"}
              </Button>
            </div>
          ) : null}
        </>
      )}

      <Sheet
        open={Boolean(active)}
        onOpenChange={(next) => {
          if (!next) setActiveId(null)
        }}
      >
        <SheetContent className="overflow-hidden data-[side=right]:sm:max-w-[560px]">
          {active && draft ? (
            <>
              <SheetHeader className="flex-row items-center gap-3">
                <PersonAvatar name={active.name} size="lg" />
                <div className="min-w-0 flex-1">
                  <SheetTitle className="truncate pr-8">{active.name}</SheetTitle>
                  <SheetDescription>
                    {[active.company, active.service_label].filter(Boolean).join(" · ")} · Received{" "}
                    {formatDateTime(active.created_at)}
                  </SheetDescription>
                </div>
              </SheetHeader>

              <div className="min-h-0 flex-1 overflow-y-auto px-4">
                <a
                  href={`mailto:${active.email}`}
                  className="inline-flex items-center gap-1.5 text-[15px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  <Mail aria-hidden="true" className="size-4" />
                  {active.email}
                </a>

                <p className="mt-5 rounded-lg bg-muted/40 p-4 text-[15px] leading-relaxed text-pretty">
                  {active.message}
                </p>

                <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">Service</dt>
                    <dd className="mt-0.5 font-medium">{active.service_label}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Source page</dt>
                    <dd className="mt-0.5 font-medium">{active.source_page ?? "—"}</dd>
                  </div>
                </dl>

                <div className="mt-5 grid gap-4 border-t pt-5 sm:grid-cols-2">
                  <div className="grid gap-1.5 text-sm font-medium">
                    <span id="enquiry-status-label">Status</span>
                    <Select
                      value={draft.status}
                      onValueChange={(next) => {
                        if (!next) return

                        setDrafts((current) => ({
                          ...current,
                          [active.id]: { ...draft, status: next },
                        }))
                      }}
                    >
                      <SelectTrigger aria-labelledby="enquiry-status-label" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>
                            {status}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1.5 text-sm font-medium">
                    <span id="enquiry-replied-label">First replied</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <DatePicker
                        aria-labelledby="enquiry-replied-label"
                        className="min-w-0 flex-1"
                        value={repliedDate}
                        onChange={(date) => {
                          setDrafts((current) => ({
                            ...current,
                            [active.id]: {
                              ...draft,
                              first_replied_at: date ? `${date}T${repliedTime || "09:00"}` : "",
                            },
                          }))
                        }}
                      />
                      <Select
                        items={timeOptions(repliedTime)}
                        value={repliedTime || null}
                        disabled={!repliedDate}
                        onValueChange={(next) => {
                          if (!next) return

                          setDrafts((current) => ({
                            ...current,
                            [active.id]: { ...draft, first_replied_at: `${repliedDate}T${next}` },
                          }))
                        }}
                      >
                        <SelectTrigger aria-label="First replied time" className="w-28">
                          <SelectValue placeholder="Time" />
                        </SelectTrigger>
                        <SelectContent>
                          {timeOptions(repliedTime).map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <section className="mt-6 border-t pt-5">
                  <h3 className="text-[15px] font-semibold">Internal notes</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Notes are append-only and never shown to the visitor.
                  </p>

                  {(active.notes ?? []).length > 0 ? (
                    <ol className="mt-4 flex flex-col gap-4 border-l border-border pl-4">
                      {(active.notes ?? []).map((note) => (
                        <li key={note.id} className="relative">
                          <span
                            aria-hidden="true"
                            className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-border ring-4 ring-card"
                          />
                          <p className="text-[15px] text-pretty">{note.body}</p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {note.author?.name ?? "System"} · {formatDateTime(note.created_at)}
                          </p>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="mt-4 text-sm text-muted-foreground">No notes yet.</p>
                  )}

                  <div className="mt-4 grid gap-3">
                    <Textarea
                      rows={3}
                      value={noteDraft}
                      aria-label="New note"
                      placeholder="Add a note for the team"
                      onChange={(event) => setNoteDraft(event.target.value)}
                    />
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={noteDraft.trim().length === 0 || pending}
                        onClick={addNote}
                      >
                        <Send aria-hidden="true" className="size-4" />
                        Add note
                      </Button>
                    </div>
                  </div>
                </section>
              </div>

              <SheetFooter>
                <div className="flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    disabled={pending}
                    onClick={() => setDeleteTarget(active.id)}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                    Delete
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={!dirty || pending}
                      onClick={discard}
                    >
                      <Undo2 aria-hidden="true" className="size-4" />
                      Discard
                    </Button>
                    <Button type="button" disabled={!dirty || pending} onClick={save}>
                      <Save aria-hidden="true" className="size-4" />
                      {pending ? "Saving…" : "Save changes"}
                    </Button>
                  </div>
                </div>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(next) => {
          if (!next) setDeleteTarget(null)
        }}
        title="Delete this enquiry?"
        description="It is removed for good, along with its internal notes. This cannot be undone."
        confirmLabel="Delete"
        pendingLabel="Deleting…"
        pending={pending}
        confirmIcon={Trash2}
        onConfirm={remove}
      />
    </div>
  )
}
