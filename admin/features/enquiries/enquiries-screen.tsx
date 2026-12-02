"use client"

import { Mail, Search, SearchX, Send } from "lucide-react"
import { useState } from "react"
import { AnimatedList } from "@/components/shared/animated-list"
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
import { Textarea } from "@/components/ui/textarea"
import { addEnquiryNoteAction, saveEnquiry } from "@/lib/actions/enquiries"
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
  const [activeId, setActiveId] = useState(initialRecords[0]?.id ?? "")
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

  const active = records.find((record) => record.id === activeId) ?? records[0]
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

  function select(id: string) {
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

  return (
    <div className="mx-auto flex h-full min-h-0 w-full flex-col lg:overflow-hidden">
      <PageHeader
        title={active?.name ?? "Enquiries"}
        description={
          active ? [active.company, active.service_label].filter(Boolean).join(" · ") : undefined
        }
        badge={draft?.status}
        badgeTone={draft ? STATUS_TONES[draft.status] : undefined}
        meta={active ? `Received ${formatDate(active.created_at)}` : undefined}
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

      <div className="mt-6 grid min-h-0 gap-6 lg:flex-1 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div className="lg:sticky lg:top-24">
          <div className="relative">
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

          <div className="mt-3 flex flex-wrap gap-1.5">
            <FilterPill
              active={statusFilter === "all"}
              layoutId="enquiry-status-pill"
              reduceMotion={null}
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
                onClick={() => setStatusFilter(status)}
              >
                {status}
              </FilterPill>
            ))}
          </div>

          <AnimatedList
            items={visible}
            getKey={(record) => record.id}
            className={cn(
              "mt-4 flex flex-col gap-1 rounded-3xl bg-muted p-2",
              visible.length === 0 && "hidden",
            )}
          >
            {(record) => (
              <button
                type="button"
                aria-current={record.id === active?.id ? "true" : undefined}
                onClick={() => select(record.id)}
                className={cn(
                  "w-full rounded-2xl px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                  record.id === active?.id
                    ? "bg-card shadow-sm ring-1 ring-border/60"
                    : "hover:bg-background/60",
                )}
              >
                <span className="block truncate text-[15px] font-medium">{record.name}</span>
                <span className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1.5 shrink-0 rounded-full bg-current",
                      toneText[STATUS_TONES[record.status]],
                    )}
                  />
                  <span className="truncate">
                    <span className={toneText[STATUS_TONES[record.status]]}>{record.status}</span> ·{" "}
                    {record.company ?? record.email}
                  </span>
                </span>
              </button>
            )}
          </AnimatedList>

          {visible.length === 0 ? (
            <EmptyState
              compact
              icon={SearchX}
              tone="info"
              title="No enquiries match"
              description="Try a different name, email or status."
              className="mt-4"
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQuery("")
                    setStatusFilter("all")
                  }}
                >
                  Clear search and status
                </Button>
              }
            />
          ) : null}
        </div>

        {active && draft ? (
          <div className="flex min-w-0 flex-col gap-6">
            <section className="rounded-4xl border bg-card p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold tracking-[-0.01em]">{active.name}</h2>
                  <a
                    href={`mailto:${active.email}`}
                    className="mt-1 inline-flex items-center gap-1.5 text-[15px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    <Mail aria-hidden="true" className="size-4" />
                    {active.email}
                  </a>
                </div>
                <p className="text-sm text-muted-foreground">
                  {active.consent_notice_version_label}
                </p>
              </div>

              <p className="mt-6 text-[15px] leading-relaxed text-pretty">{active.message}</p>

              <dl className="mt-6 grid gap-4 border-t pt-5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Service</dt>
                  <dd className="mt-0.5 font-medium">{active.service_label}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Source page</dt>
                  <dd className="mt-0.5 font-medium">{active.source_page ?? "—"}</dd>
                </div>
              </dl>

              <div className="mt-6 grid gap-4 border-t pt-5 sm:grid-cols-2">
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
            </section>

            <section className="rounded-4xl border bg-card p-6 sm:p-8">
              <h2 className="text-lg font-semibold tracking-[-0.01em]">Internal notes</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Notes are append-only and never shown to the visitor.
              </p>

              {(active.notes ?? []).length > 0 ? (
                <ul className="mt-5 flex flex-col gap-4">
                  {(active.notes ?? []).map((note) => (
                    <li key={note.id} className="rounded-2xl bg-muted/40 p-4">
                      <p className="text-[15px] text-pretty">{note.body}</p>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {note.author?.name ?? "System"} · {formatDate(note.created_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-5 text-sm text-muted-foreground">No notes yet.</p>
              )}

              <div className="mt-5 grid gap-3">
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
        ) : (
          <p className="rounded-3xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            Select an enquiry to read it.
          </p>
        )}
      </div>
    </div>
  )
}
