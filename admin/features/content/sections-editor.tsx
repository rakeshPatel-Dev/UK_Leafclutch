"use client"

import { LayoutGroup, motion } from "framer-motion"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { EditorActionBar } from "@/components/shared/editor-action-bar"
import { useRef, useState, type KeyboardEvent } from "react"
import { FieldGroupForm } from "@/features/content/field-group-form"
import { VersionList } from "@/features/content/version-list"
import { useVersionSnapshot, VersionSnapshotDialog } from "@/features/content/version-snapshot"
import { useActionToast } from "@/hooks/use-action-toast"
import { useInReviewEdit } from "@/hooks/use-in-review-edit"
import { useMediaQuery } from "@/hooks/use-media-query"
import { loadContentVersions, rollbackContentRecord, saveContentDraft } from "@/lib/actions/content"
import type { LoadedSection, SectionMeta } from "@/lib/api/content"
import type { ContentVersion, ContentVersionSummary } from "@/lib/api/types"
import {
  CONTENT_STATE_TONES,
  contentState,
  contentStateLabel,
  type ContentRecord,
  type ContentState,
} from "@/lib/content-state"
import { cloneValues, isSameValues, asFormValues } from "@/lib/forms"
import { saveKey } from "@/lib/save-queue"
import { SECTION_KEYS, type SectionKey } from "@/lib/types/content"
import { SECTION_DEFINITIONS } from "@/config/section-fields"
import type { FormValue, FormValues } from "@/lib/types/forms"
import { cn } from "@/lib/utils"
import { useSaveEvents, useSaveQueue } from "@/components/providers/save-queue-provider"
import { useSession } from "@/components/providers/session-provider"
import { InReviewEditDialog } from "@/components/shared/in-review-edit-dialog"
import { UnsavedChangesGuard } from "@/components/shared/unsaved-changes-guard"
import { TabIndicator } from "@/components/shared/tab-indicator"
import { PageHeader } from "@/components/shared/page-header"
import { RevisionHistoryButton } from "@/components/shared/revision-line"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

function initialValues(
  sections: Record<SectionKey, LoadedSection>,
): Record<SectionKey, FormValues> {
  return Object.fromEntries(
    SECTION_KEYS.map((key) => [key, cloneValues(sections[key]?.values ?? {})]),
  ) as Record<SectionKey, FormValues>
}

/** A section version's wire data wraps the payload; the form wants the payload. */
function versionValues(version: ContentVersion): FormValues {
  return asFormValues((version.data as { payload?: FormValue }).payload)
}

export function SectionsEditor({ sections }: { sections: Record<SectionKey, LoadedSection> }) {
  const queue = useSaveQueue()
  const [initial] = useState(() => {
    const base = initialValues(sections)
    const values = initialValues(sections)
    const saved = initialValues(sections)
    const confirmed = initialValues(sections)
    const meta = Object.fromEntries(
      SECTION_KEYS.map((key) => [
        key,
        sections[key]?.meta ?? {
          status: "draft" as ContentState,
          revision: 0,
          updatedBy: "Unknown",
          updatedAt: "",
        },
      ]),
    ) as Record<SectionKey, SectionMeta>
    const versions = Object.fromEntries(
      SECTION_KEYS.map((key) => [key, sections[key]?.record.draft_version_id ?? null]),
    ) as Record<SectionKey, string | null>

    for (const key of SECTION_KEYS) {
      const recordId = sections[key]?.record.id
      const entry = queue
        .getSnapshot()
        .entries.find((item) => item.key === saveKey("page-sections", recordId ?? ""))
      if (!entry) continue

      const payload = cloneValues(entry.payload)
      values[key] = payload

      if (entry.status === "failed") {
        saved[key] = cloneValues(base[key])
        continue
      }

      saved[key] = cloneValues(payload)

      if (entry.status === "succeeded" && entry.result && "draft_version_id" in entry.result) {
        const record = entry.result
        confirmed[key] = cloneValues(payload)
        versions[key] = record.draft_version_id
        meta[key] = {
          status: contentState(record),
          revision: record.revision,
          updatedBy: record.updatedBy,
          updatedAt: record.updatedAt,
        }
      }
    }

    return { values, saved, meta, versions, confirmed }
  })
  const [active, setActive] = useState<SectionKey>("hero")
  const [values, setValues] = useState(initial.values)
  const [saved, setSaved] = useState(initial.saved)
  const [meta, setMeta] = useState(initial.meta)
  const [versions, setVersions] = useState(initial.versions)
  const [busy, setBusy] = useState<"restore" | null>(null)
  const pending = busy !== null
  const confirmed = useRef<Record<SectionKey, FormValues>>(initial.confirmed)
  const inReviewEdit = useInReviewEdit()
  const { trackResult } = useActionToast()
  const { role } = useSession()
  const isAdmin = role === "admin"
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyVersions, setHistoryVersions] = useState<ContentVersionSummary[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const tabRefs = useRef(new Map<SectionKey, HTMLButtonElement>())
  const reduceMotion = useReducedMotion()
  const verticalTabs = useMediaQuery("(min-width: 1024px)")
  const versionSnapshot = useVersionSnapshot({
    collection: "page-sections",
    recordId: sections[active]?.record.id,
    versions: historyVersions,
  })

  const dirty: Record<SectionKey, boolean> = {
    hero: !isSameValues(values.hero, saved.hero),
    proof: !isSameValues(values.proof, saved.proof),
    services: !isSameValues(values.services, saved.services),
    "not-sure": !isSameValues(values["not-sure"], saved["not-sure"]),
    work: !isSameValues(values.work, saved.work),
    process: !isSameValues(values.process, saved.process),
    about: !isSameValues(values.about, saved.about),
    testimonials: !isSameValues(values.testimonials, saved.testimonials),
    faqs: !isSameValues(values.faqs, saved.faqs),
    contact: !isSameValues(values.contact, saved.contact),
  }
  const hasDirty = SECTION_KEYS.some((key) => dirty[key])

  function keyFor(key: SectionKey): string {
    return saveKey("page-sections", sections[key]?.record.id ?? "")
  }

  function applyRecord(key: SectionKey, record: ContentRecord) {
    setVersions((current) => ({ ...current, [key]: record.draft_version_id }))
    setMeta((current) => ({
      ...current,
      [key]: {
        status: contentState(record),
        revision: record.revision,
        updatedBy: record.updatedBy,
        updatedAt: record.updatedAt,
      },
    }))
  }

  function persistSection(key: SectionKey): Promise<boolean> {
    const section = sections[key]
    if (!section) return Promise.resolve(false)

    const snapshot = cloneValues(values[key])
    setSaved((current) => ({ ...current, [key]: snapshot }))

    return queue.enqueue({
      key: keyFor(key),
      subject: `${SECTION_DEFINITIONS[key].title.toLowerCase()} section`,
      payload: snapshot,
      expectedVersionId: versions[key],
      run: (expectedVersionId) =>
        saveContentDraft({
          collection: "page-sections",
          id: section.record.id,
          data: { collection: "page-sections", payload: snapshot },
          expectedVersionId,
          path: "/sections",
          record: section.record,
        }),
    })
  }

  function saveSection(key: SectionKey): Promise<boolean> {
    if (pending) return Promise.resolve(false)
    return persistSection(key)
  }

  function discardSection(key: SectionKey) {
    setValues((current) => ({ ...current, [key]: cloneValues(saved[key]) }))
  }

  /** Persist every dirty section, for the unsaved-changes guard. */
  function saveAll(): Promise<boolean> {
    const jobs = SECTION_KEYS.filter((key) => dirty[key]).map((key) => saveSection(key))
    if (jobs.length === 0) return Promise.resolve(true)
    return Promise.all(jobs).then((results) => results.every(Boolean))
  }

  useSaveEvents((event) => {
    const key = SECTION_KEYS.find((entry) => keyFor(entry) === event.key)
    if (!key) return

    if (event.type === "failure") {
      setSaved((current) => ({
        ...current,
        [key]: cloneValues(confirmed.current[key] ?? {}),
      }))
      return
    }

    if (!("draft_version_id" in event.result)) return

    const record = event.result
    confirmed.current[key] = cloneValues(event.payload)
    if (event.final) {
      setSaved((current) => ({ ...current, [key]: cloneValues(event.payload) }))
    }
    inReviewEdit.reset()
    applyRecord(key, record)
  })

  async function openHistory() {
    const section = sections[active]
    if (!section) return

    setHistoryOpen(true)
    setHistoryLoading(true)
    setHistoryError(null)

    const result = await loadContentVersions({
      collection: "page-sections",
      id: section.record.id,
    })

    setHistoryLoading(false)

    if (!result.ok) {
      setHistoryVersions([])
      setHistoryError(result.message)
      return
    }

    setHistoryVersions(result.data)
  }

  function openVersion(versionId: string) {
    setHistoryOpen(false)
    void versionSnapshot.open(versionId)
  }

  function backFromVersion() {
    versionSnapshot.close()
    setHistoryOpen(true)
  }

  async function restore(versionId: string) {
    const section = sections[active]
    if (!section || pending) return
    if (!(await queue.settle(keyFor(active)))) return

    const key = active
    setBusy("restore")

    const result = await trackResult(
      rollbackContentRecord({
        collection: "page-sections",
        id: section.record.id,
        versionId,
        path: "/sections",
      }),
      {
        pending: `Restoring ${SECTION_DEFINITIONS[key].title} version…`,
        success: `${SECTION_DEFINITIONS[key].title} version restored`,
      },
    )

    setBusy(null)

    if (!result.ok) return

    inReviewEdit.reset()
    const { record } = result.data
    const nextValues = asFormValues((result.data.values as { payload?: FormValue }).payload)

    confirmed.current[key] = cloneValues(nextValues)
    setValues((current) => ({ ...current, [key]: nextValues }))
    setSaved((current) => ({ ...current, [key]: cloneValues(nextValues) }))
    applyRecord(key, record)
    setHistoryOpen(false)
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, key: SectionKey) {
    const index = SECTION_KEYS.indexOf(key)
    const forwardKey = verticalTabs ? "ArrowDown" : "ArrowRight"
    const backwardKey = verticalTabs ? "ArrowUp" : "ArrowLeft"
    let nextIndex: number | null = null

    if (event.key === forwardKey) {
      nextIndex = (index + 1) % SECTION_KEYS.length
    } else if (event.key === backwardKey) {
      nextIndex = (index - 1 + SECTION_KEYS.length) % SECTION_KEYS.length
    } else if (event.key === "Home") {
      nextIndex = 0
    } else if (event.key === "End") {
      nextIndex = SECTION_KEYS.length - 1
    } else {
      return
    }

    event.preventDefault()
    const nextKey = SECTION_KEYS[nextIndex]
    setActive(nextKey)
    tabRefs.current.get(nextKey)?.focus()
  }

  const activeDefinition = SECTION_DEFINITIONS[active]
  const activeMeta = meta[active]

  return (
    <div className="mx-auto flex h-full min-h-0 w-full flex-col lg:overflow-hidden">
      <PageHeader
        title={activeDefinition.title}
        description={activeDefinition.description}
        badge={contentStateLabel(activeMeta.status)}
        badgeTone={CONTENT_STATE_TONES[activeMeta.status]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <EditorActionBar
              dirty={dirty[active]}
              pending={pending}
              saving={false}
              onDiscard={() => discardSection(active)}
              onSave={() => void saveSection(active)}
            />
          </div>
        }
        footer={
          <RevisionHistoryButton
            revision={activeMeta.revision}
            updatedBy={activeMeta.updatedBy}
            updatedAt={activeMeta.updatedAt}
            disabled={pending}
            onClick={openHistory}
          />
        }
      />

      <div className="mt-8 grid min-h-0 gap-6 lg:flex-1 lg:grid-cols-[236px_minmax(0,1fr)] lg:items-stretch lg:gap-8">
        <div className="min-w-0 lg:sticky lg:top-24">
          <div className="overflow-x-auto pb-1 lg:overflow-visible lg:pb-0">
            <div
              role="tablist"
              aria-label="Page sections"
              aria-orientation={verticalTabs ? "vertical" : "horizontal"}
              className="flex w-max gap-1 rounded-full border border-border/60 bg-card p-1 shadow-card lg:w-full lg:flex-col lg:rounded-3xl lg:p-2"
            >
              <LayoutGroup id="page-section-tabs">
                {SECTION_KEYS.map((key) => {
                  const selected = active === key

                  return (
                    <button
                      key={key}
                      ref={(node) => {
                        if (node) tabRefs.current.set(key, node)
                        else tabRefs.current.delete(key)
                      }}
                      id={`section-tab-${key}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls={`section-panel-${key}`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setActive(key)}
                      onKeyDown={(event) => handleTabKeyDown(event, key)}
                      className={cn(
                        "relative cursor-pointer rounded-full px-4 py-2.5 text-left text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 lg:w-full",
                        selected
                          ? "text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {selected ? <TabIndicator layoutId="page-section-tab-pill" /> : null}
                      <span className="relative z-10 flex items-center gap-2">
                        {SECTION_DEFINITIONS[key].title}
                      </span>
                      {dirty[key] ? (
                        <>
                          <motion.span
                            aria-hidden="true"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: reduceMotion ? 0 : 0.18 }}
                            className="absolute bottom-1 left-1/2 z-10 h-0.75 w-4 -translate-x-1/2 rounded-full bg-warning lg:top-1/2 lg:bottom-auto lg:left-2 lg:h-4 lg:w-0.75 lg:translate-x-0 lg:-translate-y-1/2"
                          />
                          <span className="sr-only">Unsaved changes</span>
                        </>
                      ) : null}
                    </button>
                  )
                })}
              </LayoutGroup>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <motion.div
            key={active}
            role="tabpanel"
            id={`section-panel-${active}`}
            aria-labelledby={`section-tab-${active}`}
            tabIndex={0}
            initial={reduceMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.16, ease: "easeOut" }}
            className="outline-none"
          >
            <FieldGroupForm
              groups={activeDefinition.groups}
              values={values[active]}
              baselineValues={saved[active]}
              idPrefix={`section-${active}`}
              onChange={(next) => {
                const key = active
                inReviewEdit.intercept(
                  key,
                  sections[key]?.record.draft_state === "in_review",
                  next,
                  (value) => setValues((current) => ({ ...current, [key]: value })),
                )
              }}
            />
          </motion.div>
        </div>
      </div>

      <InReviewEditDialog
        open={inReviewEdit.open}
        onOpenChange={(open) => {
          if (!open) inReviewEdit.cancel()
        }}
        onContinue={inReviewEdit.continueEditing}
      />

      <UnsavedChangesGuard
        dirty={hasDirty}
        onSave={() => {
          void saveAll()
          return Promise.resolve(true)
        }}
      />

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{activeDefinition.title} version history</DialogTitle>
            <DialogDescription>
              Every saved version, newest first.
              {isAdmin ? " Restoring republishes that version and keeps the history." : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[min(60vh,26rem)] overflow-y-auto p-1">
            <VersionList
              versions={historyVersions}
              loading={historyLoading}
              error={historyError}
              publishedVersionId={sections[active]?.record.published_version_id ?? null}
              draftVersionId={versions[active]}
              canRestore={isAdmin}
              pending={pending}
              onRestore={restore}
              onView={openVersion}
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

      <VersionSnapshotDialog
        version={versionSnapshot.version}
        previous={versionSnapshot.previous}
        loading={versionSnapshot.loading}
        error={versionSnapshot.error}
        groups={activeDefinition.groups}
        values={versionValues}
        idPrefix="section-version"
        onClose={versionSnapshot.close}
        onBack={backFromVersion}
      />
    </div>
  )
}
