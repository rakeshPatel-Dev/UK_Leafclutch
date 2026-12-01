"use client"

import { useReducedMotion } from "framer-motion"
import { FileText, Image as ImageIcon, Plus, Search } from "lucide-react"
import { useRef, useState } from "react"
import { AnimatedList } from "@/components/shared/animated-list"
import { FilterPill } from "@/components/shared/filter-pill"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MEDIA_FIELDS } from "@/config/media-fields"
import { FieldGroupForm } from "@/features/content/field-group-form"
import type { Media } from "@/lib/api/types"
import { asString, cloneValues, isSameValues } from "@/lib/forms"
import { MEDIA_RECORDS } from "@/lib/mock/media"
import type { FormValues } from "@/lib/types/forms"
import { cn } from "@/lib/utils"

function toValues(record: Media): FormValues {
  return {
    original_filename: record.original_filename,
    visibility: record.visibility,
    alt_text: record.alt_text ?? "",
    width: record.width ?? null,
    height: record.height ?? null,
  }
}

function formatSize(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`
  return `${Math.round(bytes / 1000)} kB`
}

function isImage(record: Media): boolean {
  return record.mime_type.startsWith("image/")
}

function fromUpload(file: File, id: string): Media {
  const visibility = file.type === "application/pdf" ? "private" : "public"

  return {
    id,
    bucket: visibility === "public" ? "site-media" : "proof-evidence",
    object_key: `uploads/${file.name}`,
    original_filename: file.name,
    mime_type: file.type || "application/octet-stream",
    byte_size: file.size,
    width: null,
    height: null,
    checksum: "",
    alt_text: null,
    visibility,
    uploader: { id: "you", name: "You" },
    created_at: new Date().toISOString(),
    deleted_at: null,
  }
}

export function MediaScreen() {
  const [records, setRecords] = useState<Media[]>(MEDIA_RECORDS)
  const [values, setValues] = useState<Record<string, FormValues>>(() =>
    Object.fromEntries(MEDIA_RECORDS.map((record) => [record.id, toValues(record)])),
  )
  const [saved, setSaved] = useState<Record<string, FormValues>>(() =>
    Object.fromEntries(MEDIA_RECORDS.map((record) => [record.id, toValues(record)])),
  )
  const [activeId, setActiveId] = useState(MEDIA_RECORDS[0]?.id ?? "")
  const [query, setQuery] = useState("")
  const [visibility, setVisibility] = useState("all")
  const inputRef = useRef<HTMLInputElement>(null)
  const reduceMotion = useReducedMotion()

  const active = records.find((record) => record.id === activeId) ?? records[0]
  const activeValues = active ? values[active.id] : {}
  const dirty = Boolean(active) && !isSameValues(activeValues, saved[active?.id ?? ""])
  const publicCount = records.filter((record) => record.visibility === "public").length
  const search = query.trim().toLowerCase()
  const visible = records.filter((record) => {
    const entry = values[record.id]
    const haystack =
      `${asString(entry?.original_filename)} ${asString(entry?.alt_text)}`.toLowerCase()
    const matchesQuery = search.length === 0 || haystack.includes(search)
    const matchesVisibility = visibility === "all" || asString(entry?.visibility) === visibility

    return matchesQuery && matchesVisibility
  })

  function save() {
    if (!active) return
    setSaved((current) => ({ ...current, [active.id]: cloneValues(activeValues) }))
  }

  function discard() {
    if (!active) return
    setValues((current) => ({ ...current, [active.id]: cloneValues(saved[active.id]) }))
  }

  function upload(file: File) {
    const record = fromUpload(file, crypto.randomUUID())
    const next = toValues(record)

    setRecords((current) => [record, ...current])
    setValues((current) => ({ ...current, [record.id]: next }))
    setSaved((current) => ({ ...current, [record.id]: cloneValues(next) }))
    setActiveId(record.id)
    setQuery("")
    setVisibility("all")
  }

  return (
    <div className="mx-auto flex w-full flex-col">
      <PageHeader
        title="Media library"
        description="Every image and document the site can use, and who uploaded it."
        meta={`${records.length} files · ${publicCount} public`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="ghost" disabled={!dirty} onClick={discard}>
              Discard
            </Button>
            <Button type="button" disabled={!dirty} onClick={save}>
              Save changes
            </Button>
            <input
              ref={inputRef}
              type="file"
              className="sr-only"
              accept="image/jpeg,image/png,image/webp,image/avif,application/pdf"
              aria-label="Upload media"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) upload(file)
                event.target.value = ""
              }}
            />
            <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
              <Plus aria-hidden="true" className="size-4" />
              Upload
            </Button>
          </div>
        }
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="relative max-w-sm min-w-0 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={query}
              aria-label="Search media"
              placeholder="Search media"
              className="pl-10"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { value: "all", label: "All" },
              { value: "public", label: "Public" },
              { value: "private", label: "Private" },
            ].map((option) => (
              <FilterPill
                key={option.value}
                active={visibility === option.value}
                layoutId="media-visibility-pill"
                reduceMotion={reduceMotion}
                onClick={() => setVisibility(option.value)}
              >
                {option.label}
              </FilterPill>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-8">
        <div className="min-w-0">
          <AnimatedList
            items={visible}
            getKey={(record) => record.id}
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            {(record) => {
              const entry = values[record.id]
              const publicFile = asString(entry?.visibility) === "public"
              const needsAlt = publicFile && asString(entry?.alt_text).trim().length === 0

              return (
                <button
                  type="button"
                  aria-current={record.id === active?.id ? "true" : undefined}
                  onClick={() => setActiveId(record.id)}
                  className={cn(
                    "flex w-full flex-col overflow-hidden rounded-3xl border bg-card text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                    record.id === active?.id
                      ? "border-ring ring-1 ring-ring/40"
                      : "hover:border-foreground/20",
                  )}
                >
                  <span className="flex aspect-[16/9] items-center justify-center bg-muted text-muted-foreground">
                    {isImage(record) ? (
                      <ImageIcon aria-hidden="true" className="size-5" />
                    ) : (
                      <FileText aria-hidden="true" className="size-5" />
                    )}
                  </span>
                  <span className="flex flex-col gap-1 p-3.5">
                    <span className="truncate text-sm font-medium">
                      {asString(entry?.original_filename) || "Untitled file"}
                    </span>
                    <span className="flex min-w-0 items-center gap-x-2 overflow-hidden text-sm whitespace-nowrap text-muted-foreground">
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-sm",
                          publicFile
                            ? "bg-success/10 text-success"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {publicFile ? "Public" : "Private"}
                      </span>
                      <span className="shrink-0">{formatSize(record.byte_size)}</span>
                      {record.width && record.height ? (
                        <span className="truncate">
                          {record.width} × {record.height}
                        </span>
                      ) : null}
                    </span>
                    <span
                      className={cn(
                        "line-clamp-1 text-sm text-pretty",
                        needsAlt ? "text-warning" : "text-muted-foreground",
                      )}
                    >
                      {needsAlt
                        ? "Alt text needed before this image can be used."
                        : asString(entry?.alt_text) || "No alt text."}
                    </span>
                  </span>
                </button>
              )
            }}
          </AnimatedList>
        </div>

        <div className="min-w-0">
          {active ? (
            <>
              <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
                <p className="truncate text-sm font-medium">{active.original_filename}</p>
                <p className="shrink-0 text-sm text-muted-foreground">
                  {active.uploader?.name ?? "System"} · {active.created_at.slice(0, 10)}
                </p>
              </div>
              <FieldGroupForm
                groups={MEDIA_FIELDS}
                values={activeValues}
                idPrefix={`media-${active.id}`}
                onChange={(next) => setValues((current) => ({ ...current, [active.id]: next }))}
              />
            </>
          ) : (
            <p className="rounded-3xl border border-dashed p-6 text-center text-sm text-muted-foreground">
              No media matches that search.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
