"use client"

import { Download, Mail, Search, SearchX, Send, Trash2 } from "lucide-react"
import { useState } from "react"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { FilterPill } from "@/components/shared/filter-pill"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { addEnquiryNoteAction, removeEnquiry, saveEnquiry } from "@/lib/actions/enquiries"
import type { EnquiryDetail, EnquiryStatus } from "@/lib/api/types"
import type { Tone } from "@/lib/tone"
import { toneText } from "@/lib/tone"
import { timeOptions } from "@/lib/time"
import { cn } from "@/lib/utils"

const STATUSES: readonly EnquiryStatus[] = ["New", "In progress", "Closed"]

const STATUS_TONES: Record<EnquiryStatus, Tone> = {
  New: "warning",
  "In progress": "info",
  Closed: "neutral",
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/London",
})

function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso))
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

export function EnquiriesScreen({ records: initialRecords }: { records: EnquiryDetail[] }) {
  const [records, setRecords] = useState<EnquiryDetail[]>(initialRecords)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(initialRecords.map((record) => [record.id, toDraft(record)])),
  )
  const [saved, setSaved] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(initialRecords.map((record) => [record.id, toDraft(record)])),
  )
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [noteDraft, setNoteDraft] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)

  const active = records.find((record) => record.id === activeId)
  const draft = active ? drafts[active.id] : undefined
  const [repliedDate = "", repliedTime = ""] = (draft?.first_replied_at ?? "")
    .slice(0, 16)
    .split("T")
  const dirty =
    Boolean(active) &&
    (draft?.status !== saved[active?.id ?? ""]?.status ||
      draft?.first_replied_at !== saved[active?.id ?? ""]?.first_replied_at)
  const search = query.trim().toLowerCase()
  const visible = records.filter((record) => {
    const matchesQuery =
      search.length === 0 ||
      [record.name, record.email, record.company ?? ""].some((value) =>
        value.toLowerCase().includes(search),
      )

    return matchesQuery && (statusFilter === "all" || record.status === statusFilter)
  })
  const statusCounts: Record<string, number> = {
    all: records.length,
    New: records.filter((record) => record.status === "New").length,
    "In progress": records.filter((record) => record.status === "In progress").length,
    Closed: records.filter((record) => record.status === "Closed").length,
  }

  function open(id: string) {
    setActiveId(id)
    setNoteDraft("")
  }

  async function save() {
    if (!active || !draft || pending) return

    setPending(true)
    setError(null)

    const result = await saveEnquiry({
      id: active.id,
      patch: {
        status: draft.status,
        first_replied_at: draft.first_replied_at
          ? new Date(draft.first_replied_at).toISOString()
          : null,
      },
      path: "/enquiries",
    })

    setPending(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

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
    setError(null)

    const removedId = deleteTarget
    const result = await removeEnquiry({ id: removedId, path: "/enquiries" })

    setPending(false)
    setDeleteTarget(null)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setRecords((current) => current.filter((record) => record.id !== removedId))
    if (active?.id === removedId) setActiveId(null)
  }

  async function addNote() {
    if (!active || noteDraft.trim().length === 0 || pending) return

    setPending(true)
    setError(null)

    const result = await addEnquiryNoteAction({
      id: active.id,
      body: noteDraft.trim(),
      path: "/enquiries",
    })

    setPending(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setRecords((current) =>
      current.map((record) =>
        record.id === active.id
          ? { ...record, notes: [...(record.notes ?? []), result.data] }
          : record,
      ),
    )
    setNoteDraft("")
  }

  const exportParams = new URLSearchParams()

  if (statusFilter !== "all") exportParams.set("status", statusFilter)
  if (query.trim()) exportParams.set("q", query.trim())

  return (
    <div className="mx-auto flex w-full flex-col">
      <PageHeader
        title="Enquiries"
        description="Messages from the public site. Read, reply and record the first response."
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

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-pretty text-destructive"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full max-w-xs min-w-0">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={query}
              aria-label="Search enquiries"
              placeholder="Search name, email or company"
              className="pl-10"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <FilterPill
              active={statusFilter === "all"}
              layoutId="enquiry-status-pill"
              reduceMotion={null}
              count={statusCounts.all}
              onClick={() => setStatusFilter("all")}
            >
              All
            </FilterPill>
            {STATUSES.map((status) => (
              <FilterPill
                key={status}
                active={statusFilter === status}
                layoutId="enquiry-status-pill"
                reduceMotion={null}
                count={statusCounts[status]}
                onClick={() => setStatusFilter(status)}
              >
                {status}
              </FilterPill>
            ))}
          </div>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={SearchX}
          tone="info"
          title={records.length === 0 ? "No enquiries yet" : "No enquiries match"}
          description={
            records.length === 0
              ? "Messages sent through the public contact form appear here."
              : "Try a different name, email or status."
          }
          className="mt-6"
          action={
            records.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setQuery("")
                  setStatusFilter("all")
                }}
              >
                Clear search and status
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="mt-6 overflow-hidden rounded-[20px] bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[150px]">Status</TableHead>
                <TableHead className="w-[200px]">Name</TableHead>
                <TableHead className="w-[240px]">Email</TableHead>
                <TableHead>Message</TableHead>
                <TableHead className="w-[170px]">Received</TableHead>
                <TableHead className="w-[170px]">Replied</TableHead>
                <TableHead className="w-[110px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((record) => (
                <TableRow
                  key={record.id}
                  className={cn(
                    "cursor-pointer",
                    record.id === activeId && "bg-muted/40",
                    record.status === "New" && "font-medium",
                  )}
                  onClick={() => open(record.id)}
                >
                  <TableCell>
                    <span className="inline-flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-2 rounded-full bg-current",
                          toneText[STATUS_TONES[record.status]],
                        )}
                      />
                      <span className={toneText[STATUS_TONES[record.status]]}>{record.status}</span>
                    </span>
                  </TableCell>
                  <TableCell className="font-medium">{record.name}</TableCell>
                  <TableCell className="text-muted-foreground">{record.email}</TableCell>
                  <TableCell className="max-w-[380px] truncate text-pretty">
                    {record.message}
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">
                    {formatDate(record.created_at)}
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">
                    {record.first_replied_at ? formatDate(record.first_replied_at) : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={(event) => {
                          event.stopPropagation()
                          open(record.id)
                        }}
                      >
                        Open
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete enquiry from ${record.name}`}
                        title="Delete"
                        disabled={pending}
                        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={(event) => {
                          event.stopPropagation()
                          setDeleteTarget(record.id)
                        }}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Sheet
        open={Boolean(active)}
        onOpenChange={(next) => {
          if (!next) setActiveId(null)
        }}
      >
        <SheetContent className="w-full overflow-hidden data-[side=right]:w-full data-[side=right]:sm:max-w-[560px]">
          {active && draft ? (
            <>
              <SheetHeader>
                <SheetTitle className="truncate pr-8">{active.name}</SheetTitle>
                <SheetDescription>
                  {[active.company, active.service_label].filter(Boolean).join(" · ")} · Received{" "}
                  {formatDate(active.created_at)}
                </SheetDescription>
              </SheetHeader>

              <div className="min-h-0 flex-1 overflow-y-auto px-4">
                {error ? (
                  <p
                    role="alert"
                    className="mb-4 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-pretty text-destructive"
                  >
                    {error}
                  </p>
                ) : null}

                <a
                  href={`mailto:${active.email}`}
                  className="inline-flex items-center gap-1.5 text-[15px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  <Mail aria-hidden="true" className="size-4" />
                  {active.email}
                </a>

                <p className="mt-5 rounded-3xl bg-muted/40 p-4 text-[15px] leading-relaxed text-pretty">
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
                      <Input
                        type="date"
                        aria-labelledby="enquiry-replied-label"
                        className="min-w-0 flex-1"
                        value={repliedDate}
                        onChange={(event) => {
                          const date = event.target.value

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
                            {note.author?.name ?? "System"} · {formatDate(note.created_at)}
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
                      Discard
                    </Button>
                    <Button type="button" disabled={!dirty || pending} onClick={save}>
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
        onConfirm={remove}
      />
    </div>
  )
}
