"use client"

import { FolderKanban, Plus, Search, SearchX } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useReducedMotion } from "framer-motion"
import { useSession } from "@/components/providers/session-provider"
import { EmptyState } from "@/components/shared/empty-state"
import { FilterPill } from "@/components/shared/filter-pill"
import { PageHeader } from "@/components/shared/page-header"
import { RecordCard } from "@/components/shared/record-card"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  createContentRecord,
  publishContentRecord,
  unpublishContentRecord,
} from "@/lib/actions/content"
import type { LoadedCollection } from "@/lib/api/content"
import { CONTENT_STATE_TONES, contentState, contentStateLabel } from "@/lib/content-state"
import type { ContentRecord } from "@/lib/content-state"
import { asString, asStringArray } from "@/lib/forms"
import type { FieldOption } from "@/lib/types/fields"
import { toneSoft } from "@/lib/tone"
import { cn } from "@/lib/utils"

function categoryOptions(categories: LoadedCollection): FieldOption[] {
  return categories.records.map((record) => ({
    value: record.id,
    label: asString(categories.values[record.id]?.name) || "Untitled category",
  }))
}

function categoryLabel(options: readonly FieldOption[], id: string): string {
  return options.find((option) => option.value === id)?.label ?? ""
}

function StateChip({ record }: { record: ContentRecord }) {
  const state = contentState(record)

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm",
        toneSoft[CONTENT_STATE_TONES[state]],
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {contentStateLabel(state)}
    </span>
  )
}

export function ProjectsScreen({
  categories,
  projects,
}: {
  categories: LoadedCollection
  projects: LoadedCollection
}) {
  const [records, setRecords] = useState<ContentRecord[]>(projects.records)
  const [values, setValues] = useState(projects.values)
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("all")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmUnpublish, setConfirmUnpublish] = useState<ContentRecord | null>(null)
  const [selected, setSelected] = useState<ContentRecord | null>(null)
  const reduceMotion = useReducedMotion()
  const { role } = useSession()
  const router = useRouter()
  const isAdmin = role === "admin"
  const options = categoryOptions(categories)

  const search = query.trim().toLowerCase()
  const visible = records.filter((record) => {
    const entry = values[record.id]
    const haystack = `${asString(entry?.title)} ${asString(entry?.client_need)}`.toLowerCase()
    const matchesQuery = search.length === 0 || haystack.includes(search)
    const matchesCategory = category === "all" || asString(entry?.service_category_id) === category

    return matchesQuery && matchesCategory
  })
  const categoryCounts: Record<string, number> = {
    all: records.length,
    ...Object.fromEntries(
      options.map((option) => [
        option.value,
        records.filter(
          (record) => asString(values[record.id]?.service_category_id) === option.value,
        ).length,
      ]),
    ),
  }

  async function add() {
    if (pending) return

    setPending(true)
    setError(null)

    const id = crypto.randomUUID()
    const result = await createContentRecord({
      collection: "projects",
      data: {
        collection: "projects",
        title: "Untitled project",
        client_need: "Not set",
        work_done: "Not set",
        result: null,
        technologies: [],
        service_category_id: null,
        media: [],
      },
      slug: `untitled-${id.slice(0, 8)}`,
      path: "/projects",
    })

    setPending(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    router.push(`/projects/${result.data.record.id}`)
  }

  async function publish(record: ContentRecord) {
    if (pending) return

    setPending(true)
    setError(null)

    const result = await publishContentRecord({
      collection: "projects",
      id: record.id,
      path: "/projects",
    })

    setPending(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setRecords((current) => current.map((entry) => (entry.id === record.id ? result.data : entry)))
  }

  async function unpublish() {
    if (!confirmUnpublish || pending) return

    const target = confirmUnpublish
    setPending(true)
    setError(null)

    const result = await unpublishContentRecord({
      collection: "projects",
      id: target.id,
      path: "/projects",
    })

    setPending(false)
    setConfirmUnpublish(null)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setRecords((current) =>
      current.map((entry) => (entry.id === target.id ? result.data.record : entry)),
    )
    setValues((current) => ({ ...current, [target.id]: result.data.values }))
  }

  return (
    <div className="mx-auto flex w-full flex-col">
      <PageHeader
        title="Projects"
        description="Case studies the site can show. A project needs an active client approval before it can be published."
        actions={
          <Button type="button" disabled={pending} onClick={add}>
            <Plus aria-hidden="true" className="size-4" />
            {pending ? "Creating…" : "New project"}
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
              aria-label="Search projects"
              placeholder="Search projects"
              className="pl-10"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <FilterPill
              active={category === "all"}
              layoutId="project-category-pill"
              reduceMotion={reduceMotion}
              count={categoryCounts.all}
              onClick={() => setCategory("all")}
            >
              All
            </FilterPill>
            {options.map((option) => (
              <FilterPill
                key={option.value}
                active={category === option.value}
                layoutId="project-category-pill"
                reduceMotion={reduceMotion}
                count={categoryCounts[option.value]}
                onClick={() => setCategory(option.value)}
              >
                {option.label}
              </FilterPill>
            ))}
          </div>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={records.length === 0 ? FolderKanban : SearchX}
          tone={records.length === 0 ? "info" : "neutral"}
          title={records.length === 0 ? "No projects yet" : "Nothing matches that search"}
          description={
            records.length === 0
              ? "Create the first project, then fill in the brief and media."
              : "Try another word, or clear the search and category."
          }
          className="mt-8"
          action={
            records.length === 0 ? (
              <Button type="button" disabled={pending} onClick={add}>
                <Plus aria-hidden="true" className="size-4" />
                New project
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setQuery("")
                  setCategory("all")
                }}
              >
                Clear search and filter
              </Button>
            )
          }
        />
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((record) => {
            const entry = values[record.id]
            const state = contentState(record)
            const approvalActive = Boolean(record.approval?.active)
            const canPublish = isAdmin && state !== "published"
            const approvalBlocked = state !== "published" && !approvalActive
            const categoryName = categoryLabel(options, asString(entry?.service_category_id))

            return (
              <RecordCard
                key={record.id}
                href={`/projects/${record.id}`}
                title={asString(entry?.title) || "Untitled project"}
                icon={FolderKanban}
                tone={CONTENT_STATE_TONES[state]}
                meta={
                  <>
                    <span className="text-foreground/70">
                      {categoryName || "No service category"}
                    </span>
                    {" · "}
                    {asString(entry?.client_need) || "No client brief yet."}
                  </>
                }
                chips={
                  <>
                    <StateChip record={record} />
                    {state !== "published" ? (
                      approvalActive ? (
                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm",
                            toneSoft.success,
                          )}
                        >
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                          Approved
                        </span>
                      ) : (
                        <Link
                          href={`/approvals?record=${record.id}`}
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/40",
                            toneSoft.warning,
                          )}
                        >
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                          Needs approval
                        </Link>
                      )
                    ) : null}
                  </>
                }
                footer={
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelected(record)}
                    >
                      Open
                    </Button>
                    <Link
                      href={`/projects/${record.id}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      Edit
                    </Link>
                    {canPublish ? (
                      <Button
                        type="button"
                        variant="success"
                        size="sm"
                        disabled={pending || approvalBlocked}
                        title={
                          approvalBlocked ? "Record an active client approval first" : undefined
                        }
                        onClick={() => publish(record)}
                      >
                        Publish
                      </Button>
                    ) : null}
                    {isAdmin && state === "published" ? (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={pending}
                        onClick={() => setConfirmUnpublish(record)}
                      >
                        Unpublish
                      </Button>
                    ) : null}
                  </>
                }
              />
            )
          })}
        </div>
      )}

      <Sheet
        open={selected !== null}
        onOpenChange={(next) => {
          if (!next) setSelected(null)
        }}
      >
        <SheetContent className="w-full data-[side=right]:w-full data-[side=right]:sm:max-w-[560px]">
          {selected ? (
            <>
              <SheetHeader>
                <SheetTitle className="truncate pr-8">
                  {asString(values[selected.id]?.title) || "Untitled project"}
                </SheetTitle>
                <SheetDescription>
                  {categoryLabel(options, asString(values[selected.id]?.service_category_id)) ||
                    "No service category"}
                </SheetDescription>
              </SheetHeader>
              <div className="min-h-0 flex-1 overflow-y-auto px-4">
                <div className="flex flex-wrap gap-2">
                  <StateChip record={selected} />
                  {contentState(selected) !== "published" ? (
                    selected.approval?.active ? (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm",
                          toneSoft.success,
                        )}
                      >
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                        Client approved
                      </span>
                    ) : (
                      <Link
                        href={`/approvals?record=${selected.id}`}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm underline-offset-4 hover:underline",
                          toneSoft.warning,
                        )}
                      >
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                        Needs client approval
                      </Link>
                    )
                  ) : null}
                </div>

                <dl className="mt-6 grid gap-5 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Client need</dt>
                    <dd className="mt-1 text-[15px] text-pretty">
                      {asString(values[selected.id]?.client_need) || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Work done</dt>
                    <dd className="mt-1 text-[15px] text-pretty">
                      {asString(values[selected.id]?.work_done) || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Result</dt>
                    <dd className="mt-1 text-[15px] text-pretty">
                      {asString(values[selected.id]?.result) || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Technologies</dt>
                    <dd className="mt-1 text-[15px] text-pretty">
                      {asStringArray(values[selected.id]?.technologies).join(", ") || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Updated</dt>
                    <dd className="mt-1 text-[15px]">
                      {selected.updatedBy} · {selected.updatedAt}
                    </dd>
                  </div>
                </dl>
              </div>
              <div className="mt-auto flex items-center justify-end gap-2 p-4">
                <Button type="button" variant="ghost" onClick={() => setSelected(null)}>
                  Close
                </Button>
                <Link
                  href={`/projects/${selected.id}`}
                  className={buttonVariants({ variant: "default", size: "sm" })}
                >
                  Edit project
                </Link>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmUnpublish !== null}
        onOpenChange={(next) => {
          if (!next) setConfirmUnpublish(null)
        }}
        title="Unpublish this project?"
        description="It leaves the public site until you publish it again. A draft copy is kept."
        confirmLabel="Unpublish"
        pendingLabel="Unpublishing…"
        pending={pending}
        onConfirm={unpublish}
      />
    </div>
  )
}
