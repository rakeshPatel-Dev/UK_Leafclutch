"use client"

import { useReducedMotion } from "framer-motion"
import { FileText, Image as ImageIcon, Plus, Search } from "lucide-react"
import { useRef, useState } from "react"
import { AnimatedList } from "@/components/shared/animated-list"
import { FilterPill } from "@/components/shared/filter-pill"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MEDIA_FIELDS } from "@/config/media-fields"
import { FieldGroupForm } from "@/features/content/field-group-form"
import { saveMedia } from "@/lib/actions/media"
import type { Media, MediaPatch } from "@/lib/api/types"
import { asString, cloneValues, isSameValues } from "@/lib/forms"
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

export function MediaScreen({ records: initialRecords }: { records: Media[] }) {
  const [records, setRecords] = useState<Media[]>(initialRecords)
  const [values, setValues] = useState<Record<string, FormValues>>(() =>
    Object.fromEntries(initialRecords.map((record) => [record.id, toValues(record)])),
  )
  const [saved, setSaved] = useState<Record<string, FormValues>>(() =>
    Object.fromEntries(initialRecords.map((record) => [record.id, toValues(record)])),
  )
  const [activeId, setActiveId] = useState(initialRecords[0]?.id ?? "")
  const [query, setQuery] = useState("")
  const [visibility, setVisibility] = useState("all")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [uploadAlt, setUploadAlt] = useState("")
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

  async function save() {
    if (!active || pending) return

    setPending(true)
    setError(null)

    const patch: MediaPatch = {
      original_filename: asString(activeValues.original_filename),
      alt_text: asString(activeValues.alt_text).trim() || null,
      visibility: asString(activeValues.visibility) === "private" ? "private" : "public",
      width: typeof activeValues.width === "number" ? activeValues.width : null,
      height: typeof activeValues.height === "number" ? activeValues.height : null,
    }
    const result = await saveMedia({ id: active.id, patch, path: "/media" })

    setPending(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setRecords((current) =>
      current.map((record) => (record.id === result.data.id ? result.data : record)),
    )
    setSaved((current) => ({ ...current, [active.id]: cloneValues(activeValues) }))
  }

  function discard() {
    if (!active) return
    setValues((current) => ({ ...current, [active.id]: cloneValues(saved[active.id]) }))
  }

  async function upload(file: File, altText: string) {
    setPending(true)
    setError(null)

    const fileVisibility = file.type === "application/pdf" ? "private" : "public"
    const form = new FormData()
    form.set("file", file)
    form.set("visibility", fileVisibility)
    if (altText.trim()) form.set("alt_text", altText.trim())

    try {
      const response = await fetch("/api/admin/media/upload", { method: "POST", body: form })

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string }
        } | null
        setError(body?.error?.message ?? "That file could not be uploaded.")
        return
      }

      const media = (await response.json()) as Media
      const next = toValues(media)

      setRecords((current) => [media, ...current])
      setValues((current) => ({ ...current, [media.id]: next }))
      setSaved((current) => ({ ...current, [media.id]: cloneValues(next) }))
      setActiveId(media.id)
      setQuery("")
      setVisibility("all")
      setPendingFile(null)
      setUploadAlt("")
    } catch {
      setError("That file could not be uploaded.")
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mx-auto flex w-full flex-col">
      <PageHeader
        title="Media library"
        description="Every image and document the site can use, and who uploaded it."
        meta={`${records.length} files · ${publicCount} public`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="ghost" disabled={!dirty || pending} onClick={discard}>
              Discard
            </Button>
            <Button type="button" disabled={!dirty || pending} onClick={save}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
            <input
              ref={inputRef}
              type="file"
              className="sr-only"
              accept="image/jpeg,image/png,image/webp,image/avif,application/pdf"
              aria-label="Upload media"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) {
                  setPendingFile(file)
                  setUploadAlt("")
                }
                event.target.value = ""
              }}
            />
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => inputRef.current?.click()}
            >
              <Plus aria-hidden="true" className="size-4" />
              Upload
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

      <Dialog
        open={pendingFile !== null}
        onOpenChange={(open) => {
          if (!open && !pending) {
            setPendingFile(null)
            setUploadAlt("")
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Upload file</DialogTitle>
            <DialogDescription className="truncate">{pendingFile?.name}</DialogDescription>
          </DialogHeader>
          {pendingFile?.type.startsWith("image/") ? (
            <div className="flex flex-col gap-2">
              <Label htmlFor="upload-alt-text">Alt text</Label>
              <Input
                id="upload-alt-text"
                value={uploadAlt}
                maxLength={1000}
                onChange={(event) => setUploadAlt(event.target.value)}
              />
              <p className="text-sm text-pretty text-muted-foreground">
                Describe the image for people who cannot see it. Public images need this before they
                can be used.
              </p>
            </div>
          ) : (
            <p className="text-sm text-pretty text-muted-foreground">
              PDFs are stored privately and are not shown on the public site.
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => {
                setPendingFile(null)
                setUploadAlt("")
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={
                pending ||
                !pendingFile ||
                (pendingFile.type.startsWith("image/") && uploadAlt.trim().length === 0)
              }
              onClick={() => {
                if (pendingFile) void upload(pendingFile, uploadAlt)
              }}
            >
              {pending ? "Uploading…" : "Upload"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
