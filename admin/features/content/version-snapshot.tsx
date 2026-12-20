"use client"

import { ArrowLeft, Loader2, X } from "lucide-react"
import { useState } from "react"

import { InlineAlert } from "@/components/shared/inline-alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldGroupForm } from "@/features/content/field-group-form"
import { loadContentVersion } from "@/lib/actions/content"
import type { Collection, ContentVersion, ContentVersionSummary } from "@/lib/api/types"
import { asFormValues } from "@/lib/forms"
import { formatDateTime } from "@/lib/time"
import type { FieldGroup } from "@/lib/types/fields"
import type { FormValues } from "@/lib/types/forms"

/** Loads the clicked version and the one before it, for the diff highlights. */
export function useVersionSnapshot({
  collection,
  recordId,
  versions,
}: {
  collection: Collection
  recordId: string | null | undefined
  versions: ContentVersionSummary[]
}) {
  const [version, setVersion] = useState<ContentVersion | null>(null)
  const [previous, setPrevious] = useState<ContentVersion | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function open(versionId: string) {
    if (!recordId) return

    setVersion(null)
    setPrevious(null)
    setError(null)
    setLoading(true)

    const summary = versions.find((entry) => entry.id === versionId)
    const previousSummary = versions
      .filter((entry) => summary && entry.version_number < summary.version_number)
      .sort((left, right) => right.version_number - left.version_number)[0]

    const [result, previousResult] = await Promise.all([
      loadContentVersion({ collection, id: recordId, versionId }),
      previousSummary
        ? loadContentVersion({ collection, id: recordId, versionId: previousSummary.id })
        : Promise.resolve(null),
    ])

    setLoading(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setVersion(result.data)
    setPrevious(previousResult?.ok ? previousResult.data : null)
  }

  function close() {
    setVersion(null)
    setPrevious(null)
    setError(null)
    setLoading(false)
  }

  return { version, previous, loading, error, open, close }
}

export function VersionSnapshotDialog({
  version,
  previous,
  loading,
  error,
  groups,
  values = defaultValues,
  idPrefix,
  onClose,
  onBack,
  embedded = false,
}: {
  version: ContentVersion | null
  previous: ContentVersion | null
  loading: boolean
  error: string | null
  groups: readonly FieldGroup[]
  values?: (version: ContentVersion) => FormValues
  idPrefix: string
  onClose: () => void
  onBack?: () => void
  embedded?: boolean
}) {
  return (
    <Dialog
      open={loading || version !== null || error !== null}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {version ? `Version ${version.version_number}` : "Version snapshot"}
          </DialogTitle>
          <DialogDescription>
            {version
              ? `${version.created_by?.name ?? "Unknown"} · ${formatDateTime(version.created_at)}. Read-only.`
              : "Read-only snapshot of the saved version."}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[min(65vh,32rem)] overflow-y-auto rounded-2xl bg-card">
          {loading ? (
            <p className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              Loading snapshot…
            </p>
          ) : error ? (
            <InlineAlert className="m-4">{error}</InlineAlert>
          ) : version ? (
            <fieldset disabled className="min-w-0">
              <FieldGroupForm
                groups={groups}
                values={values(version)}
                previousValues={previous ? values(previous) : undefined}
                idPrefix={`${idPrefix}-${version.version_number}`}
                onChange={() => {}}
                embedded={embedded}
              />
            </fieldset>
          ) : null}
        </div>

        <DialogFooter className={onBack ? "sm:justify-between" : undefined}>
          {onBack ? (
            <Button type="button" variant="ghost" onClick={onBack}>
              <ArrowLeft aria-hidden="true" className="size-4" />
              Back
            </Button>
          ) : null}
          <Button type="button" variant="ghost" onClick={onClose}>
            <X aria-hidden="true" className="size-4" />
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function defaultValues(version: ContentVersion): FormValues {
  return asFormValues(version.data)
}
