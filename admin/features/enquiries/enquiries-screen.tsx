"use client"

import { Mail, Search, Send } from "lucide-react"
import { useState } from "react"
import { AnimatedList } from "@/components/shared/animated-list"
import { FilterPill } from "@/components/shared/filter-pill"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import type { EnquiryDetail, EnquiryStatus } from "@/lib/api/types"
import { ENQUIRY_RECORDS } from "@/lib/mock/enquiries"
import { cn } from "@/lib/utils"

const STATUSES: readonly EnquiryStatus[] = ["New", "In progress", "Closed"]

const STATUS_DOTS: Record<EnquiryStatus, string> = {
  New: "bg-warning",
  "In progress": "bg-brand",
  Closed: "bg-muted-foreground/50",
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

export function EnquiriesScreen() {
  const [records, setRecords] = useState<EnquiryDetail[]>(ENQUIRY_RECORDS)
  const [activeId, setActiveId] = useState(ENQUIRY_RECORDS[0]?.id ?? "")
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(ENQUIRY_RECORDS.map((record) => [record.id, toDraft(record)])),
  )
  const [saved, setSaved] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(ENQUIRY_RECORDS.map((record) => [record.id, toDraft(record)])),
  )
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [noteDraft, setNoteDraft] = useState("")

  const active = records.find((record) => record.id === activeId) ?? records[0]
  const draft = active ? drafts[active.id] : undefined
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

  function save() {
    if (!active || !draft) return

    setRecords((current) =>
      current.map((record) =>
        record.id === active.id
          ? {
              ...record,
              status: draft.status,
              first_replied_at: draft.first_replied_at ? `${draft.first_replied_at}:00Z` : null,
            }
          : record,
      ),
    )
    setSaved((current) => ({ ...current, [active.id]: { ...draft } }))
  }

  function discard() {
    if (!active) return
    setDrafts((current) => ({ ...current, [active.id]: { ...saved[active.id] } }))
  }

  function addNote() {
    if (!active || noteDraft.trim().length === 0) return

    const body = noteDraft.trim()
    setRecords((current) =>
      current.map((record) =>
        record.id === active.id
          ? {
              ...record,
              notes: [
                ...(record.notes ?? []),
                {
                  id: crypto.randomUUID(),
                  body,
                  author: { id: "you", name: "You" },
                  created_at: new Date().toISOString(),
                },
              ],
            }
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
        badge={active?.status}
        meta={active ? `Received ${formatDate(active.created_at)}` : undefined}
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
            className="mt-4 flex flex-col gap-1 rounded-3xl bg-muted p-2"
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
                    className={cn("size-1.5 shrink-0 rounded-full", STATUS_DOTS[record.status])}
                  />
                  <span className="truncate">
                    {record.status} · {record.company ?? record.email}
                  </span>
                </span>
              </button>
            )}
          </AnimatedList>

          {visible.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-pretty text-muted-foreground">
              No enquiries match that search.
            </p>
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
                <label className="grid gap-1.5 text-sm font-medium">
                  Status
                  <NativeSelect
                    value={draft.status}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [active.id]: { ...draft, status: event.target.value as EnquiryStatus },
                      }))
                    }
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </NativeSelect>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  First replied
                  <Input
                    type="datetime-local"
                    value={draft.first_replied_at}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [active.id]: { ...draft, first_replied_at: event.target.value },
                      }))
                    }
                  />
                </label>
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
                    disabled={noteDraft.trim().length === 0}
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
