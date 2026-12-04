"use client"

import { useReducedMotion } from "framer-motion"
import { ExternalLink, FileText, Image as ImageIcon, Plus, Search, Trash2 } from "lucide-react"
import NextImage from "next/image"
import { useRef, useState } from "react"
import { useSession } from "@/components/providers/session-provider"
import { AnimatedList } from "@/components/shared/animated-list"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { MEDIA_FIELDS } from "@/config/media-fields"
import { FieldGroupForm } from "@/features/content/field-group-form"
import { removeMedia, saveMedia } from "@/lib/actions/media"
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

/** A lazy thumbnail served through the admin's signed media route. */
function MediaThumbnail({ record, className }: { record: Media; className?: string }) {
  const [failed, setFailed] = useState(false)
  const image = isImage(record)

  return (
    <span
      className={cn(
        "relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-muted text-muted-foreground",
        className,
      )}
    >
      {image && !failed ? (
        <NextImage
          src={`/api/admin/media/${record.id}/file`}
          alt=""
          fill
          unoptimized
          sizes="(min-width: 1536px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="flex flex-col items-center gap-1.5 px-3 text-center text-sm">
          {image ? (
            <ImageIcon aria-hidden="true" className="size-6" />
          ) : (
            <FileText aria-hidden="true" className="size-6" />
          )}
          <span>{image ? "Preview unavailable" : "No thumbnail"}</span>
        </span>
      )}
    </span>
  )
}

const FILTERS = [
  { value: "all", label: "All" },
  { value: "public", label: "Public" },
  { value: "private", label: "Private" },
  { value: "images", label: "Images" },
  { value: "documents", label: "Documents" },
  { value: "missing-alt", label: "Missing alt" },
] as const

export function MediaScreen({ records: initialRecords }: { records: Media[] }) {
  const [records, setRecords] = useState<Media[]>(initialRecords)
  const [values, setValues] = useState<Record<string, FormValues>>(() =>
    Object.fromEntries(initialRecords.map((record) => [record.id, toValues(record)])),
  )
  const [saved, setSaved] = useState<Record<string, FormValues>>(() =>
    Object.fromEntries(initialRecords.map((record) => [record.id, toValues(record)])),
  )
  const [activeId, setActiveId] = useState(initialRecords[0]?.id ?? "")
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<string>("all")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [uploadAlt, setUploadAlt] = useState("")
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const reduceMotion = useReducedMotion()
  const { role } = useSession()
  const isAdmin = role === "admin"

  const active = records.find((record) => record.id === activeId) ?? records[0]
  const activeValues = active ? values[active.id] : {}
  const dirty = Boolean(active) && !isSameValues(activeValues, saved[active?.id ?? ""])
  const isPublic = (id: string) => asString(values[id]?.visibility) === "public"
  const filterCounts: Record<string, number> = {
    all: records.length,
    public: records.filter((record) => isPublic(record.id)).length,
    private: records.filter((record) => !isPublic(record.id)).length,
    images: records.filter((record) => isImage(record)).length,
    documents: records.filter((record) => !isImage(record)).length,
    "missing-alt": records.filter(
      (record) => isPublic(record.id) && asString(values[record.id]?.alt_text).trim().length === 0,
    ).length,
  }
  const search = query.trim().toLowerCase()
  const visible = records.filter((record) => {
    const entry = values[record.id]
    const haystack =
      `${asString(entry?.original_filename)} ${asString(entry?.alt_text)}`.toLowerCase()
    const publicFile = asString(entry?.visibility) === "public"
    const matchesQuery = search.length === 0 || haystack.includes(search)
    const matchesFilter =
      filter === "all" ||
      (filter === "public" && publicFile) ||
      (filter === "private" && !publicFile) ||
      (filter === "images" && isImage(record)) ||
      (filter === "documents" && !isImage(record)) ||
      (filter === "missing-alt" && publicFile && asString(entry?.alt_text).trim().length === 0)

    return matchesQuery && matchesFilter
  })

  function open(record: Media) {
    setActiveId(record.id)
    setInspectorOpen(true)
  }

  function toggleSelected(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    )
  }

  async function removeSelected() {
    if (selectedIds.length === 0 || pending) return

    setPending(true)
    setError(null)

    const results = await Promise.all(selectedIds.map((id) => removeMedia({ id, path: "/media" })))
    const removed = new Set(selectedIds.filter((_, index) => results[index]?.ok))
    const failed = results.find((result) => !result.ok)

    setPending(false)
    setConfirmBulkDelete(false)

    if (failed && !failed.ok) setError(failed.message)

    setRecords((current) => current.filter((record) => !removed.has(record.id)))
    setSelectedIds([])
  }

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

  async function remove() {
    if (!active || pending) return

    setPending(true)
    setError(null)

    const result = await removeMedia({ id: active.id, path: "/media" })
    const removedId = active.id

    setPending(false)
    setConfirmDelete(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    const remaining = records.filter((record) => record.id !== removedId)
    setRecords(remaining)

    if (active?.id === removedId) {
      setActiveId(remaining[0]?.id ?? "")
      setInspectorOpen(false)
    }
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
      setInspectorOpen(true)
      setQuery("")
      setFilter("all")
      setPendingFile(null)
      setUploadAlt("")
    } catch {
      setError("That file could not be uploaded.")
    } finally {
      setPending(false)
    }
  }

  const errorBanner = error ? (
    <p
      role="alert"
      className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-pretty text-destructive"
    >
      {error}
    </p>
  ) : null

  return (
    <div className="mx-auto flex w-full flex-col">
      <PageHeader
        title="Media library"
        description="Every image and document the site can use, and who uploaded it."
        actions={
          <>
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
          </>
        }
      />

      {errorBanner ? <div className="mt-4">{errorBanner}</div> : null}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full max-w-xs min-w-0">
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
            {FILTERS.map((option) => (
              <FilterPill
                key={option.value}
                active={filter === option.value}
                layoutId="media-filter-pill"
                reduceMotion={reduceMotion}
                count={filterCounts[option.value]}
                onClick={() => setFilter(option.value)}
              >
                {option.label}
              </FilterPill>
            ))}
          </div>
        </div>
      </div>

      {selectedIds.length > 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-card p-3 shadow-card">
          <p className="text-sm font-medium tabular-nums">{selectedIds.length} selected</p>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedIds([])}>
              Clear
            </Button>
            {isAdmin ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={pending}
                onClick={() => setConfirmBulkDelete(true)}
              >
                <Trash2 aria-hidden="true" className="size-4" />
                Delete {selectedIds.length}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {visible.length === 0 ? (
        <p className="mt-8 rounded-3xl border border-dashed px-6 py-10 text-center text-sm text-pretty text-muted-foreground">
          {records.length === 0
            ? "No files yet. Upload the first image or document."
            : "No files match that search and filter."}
        </p>
      ) : (
        <AnimatedList
          items={visible}
          getKey={(record) => record.id}
          className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
        >
          {(record) => {
            const entry = values[record.id]
            const publicFile = asString(entry?.visibility) === "public"
            const needsAlt = publicFile && asString(entry?.alt_text).trim().length === 0
            const unsaved = !isSameValues(entry, saved[record.id])
            const selected = selectedIds.includes(record.id)

            return (
              <div key={record.id} className="group/card relative">
                <label
                  className={cn(
                    "absolute top-3 left-3 z-20 grid size-7 cursor-pointer place-items-center rounded-full bg-card/90 shadow-sm ring-1 ring-border/60 transition-opacity focus-within:opacity-100 lg:focus-within:opacity-100",
                    selected
                      ? "opacity-100"
                      : "opacity-100 lg:opacity-0 lg:group-hover/card:opacity-100",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    aria-label={`Select ${asString(entry?.original_filename) || "file"}`}
                    onChange={() => toggleSelected(record.id)}
                    className="size-4 accent-primary"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => open(record)}
                  className={cn(
                    "group relative flex w-full flex-col overflow-hidden rounded-[20px] bg-card text-left shadow-card transition-shadow duration-200 outline-none hover:shadow-raised focus-visible:ring-[3px] focus-visible:ring-ring/40",
                    selected && "ring-2 ring-primary/40",
                  )}
                >
                  <MediaThumbnail record={record} />
                  <span className="flex flex-col gap-1.5 p-4">
                    <span className="truncate text-[15px] font-medium">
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
                  {unsaved ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute top-3 right-12 size-2 rounded-full bg-warning ring-2 ring-card"
                      />
                      <span className="sr-only">Unsaved changes</span>
                    </>
                  ) : null}
                </button>
                {isAdmin ? (
                  <button
                    type="button"
                    aria-label={`Delete ${asString(entry?.original_filename) || "file"}`}
                    title="Delete"
                    disabled={pending}
                    onClick={(event) => {
                      event.stopPropagation()
                      setActiveId(record.id)
                      setConfirmDelete(true)
                    }}
                    className="absolute top-3 right-3 z-20 grid size-7 place-items-center rounded-full bg-card/90 text-muted-foreground opacity-100 shadow-sm ring-1 ring-border/60 transition-opacity outline-none hover:bg-destructive/10 hover:text-destructive focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-50 lg:opacity-0 lg:group-hover/card:opacity-100 lg:focus-visible:opacity-100"
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </button>
                ) : null}
              </div>
            )
          }}
        </AnimatedList>
      )}

      <ConfirmDialog
        open={confirmBulkDelete}
        onOpenChange={setConfirmBulkDelete}
        title={`Delete ${selectedIds.length} ${selectedIds.length === 1 ? "file" : "files"}?`}
        description="They leave the library and can no longer be used. Files still referenced by content cannot be deleted."
        confirmLabel={`Delete ${selectedIds.length}`}
        pendingLabel="Deleting…"
        pending={pending}
        onConfirm={removeSelected}
      />

      <Sheet
        open={inspectorOpen && Boolean(active)}
        onOpenChange={(next) => {
          if (!pending) setInspectorOpen(next)
        }}
      >
        <SheetContent className="w-full overflow-hidden data-[side=right]:w-full data-[side=right]:sm:max-w-[480px]">
          <SheetHeader>
            <SheetTitle className="truncate pr-8">
              {active ? asString(activeValues.original_filename) || "Untitled file" : "File"}
            </SheetTitle>
            <SheetDescription>
              {active
                ? `${active.uploader?.name ?? "System"} · ${active.created_at.slice(0, 10)} · ${formatSize(active.byte_size)}`
                : null}
            </SheetDescription>
          </SheetHeader>

          <div className="min-h-0 flex-1 overflow-y-auto px-4">
            {active ? (
              <>
                <MediaThumbnail record={active} className="mb-4 rounded-2xl" />
                {errorBanner ? <div className="mb-4">{errorBanner}</div> : null}
                <FieldGroupForm
                  groups={MEDIA_FIELDS}
                  values={activeValues}
                  idPrefix={`media-${active.id}`}
                  onChange={(next) => setValues((current) => ({ ...current, [active.id]: next }))}
                />
              </>
            ) : null}
          </div>

          <SheetFooter>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  nativeButton={false}
                  disabled={!active || dirty}
                  title={dirty ? "Save or discard your changes first" : undefined}
                  render={
                    <a
                      href={active ? `/api/admin/media/${active.id}/file` : undefined}
                      target="_blank"
                      rel="noreferrer"
                    />
                  }
                >
                  <ExternalLink aria-hidden="true" className="size-4" />
                  Open file
                </Button>
                {isAdmin ? (
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={!active || dirty || pending}
                    title={dirty ? "Save or discard your changes first" : undefined}
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                    Delete
                  </Button>
                ) : null}
              </div>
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
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this file?"
        description="It leaves the library and can no longer be used. Files still referenced by content cannot be deleted."
        confirmLabel="Delete"
        pendingLabel="Deleting…"
        pending={pending}
        onConfirm={remove}
      />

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
