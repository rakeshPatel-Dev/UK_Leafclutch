"use client"

import { LayoutGroup, motion } from "framer-motion"
import { EyeOff, Globe2, Send } from "lucide-react"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { useRef, useState, type KeyboardEvent } from "react"
import { useSession } from "@/components/providers/session-provider"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { EditorActionBar } from "@/components/shared/editor-action-bar"
import { InlineAlert } from "@/components/shared/inline-alert"
import { TabIndicator } from "@/components/shared/tab-indicator"
import { PageHeader } from "@/components/shared/page-header"
import { RevisionHistoryButton } from "@/components/shared/revision-line"
import { InReviewEditDialog } from "@/components/shared/in-review-edit-dialog"
import { UnsavedChangesGuard } from "@/components/shared/unsaved-changes-guard"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { SETTINGS_TABS } from "@/config/settings-fields"
import { FieldGroupForm } from "@/features/content/field-group-form"
import { VersionList } from "@/features/content/version-list"
import { useActionToast } from "@/hooks/use-action-toast"
import { useInReviewEdit } from "@/hooks/use-in-review-edit"
import { useMediaQuery } from "@/hooks/use-media-query"
import {
  loadContentVersion,
  loadContentVersions,
  publishContentRecord,
  rollbackContentRecord,
  saveContentDraft,
  submitContentRecord,
  unpublishContentRecord,
} from "@/lib/actions/content"
import type { LoadedSingleton } from "@/lib/api/content"
import type { ContentVersion, ContentVersionSummary } from "@/lib/api/types"
import { CONTENT_STATE_TONES, contentState, contentStateLabel } from "@/lib/content-state"
import { asFormValues, cloneValues, getFieldValue, isSameValues, setFieldValue } from "@/lib/forms"
import { formatDateTime } from "@/lib/time"
import type { SettingsTabId } from "@/lib/types/fields"
import type { FormValues } from "@/lib/types/forms"
import { cn } from "@/lib/utils"

const TAB_IDS = SETTINGS_TABS.map((tab) => tab.id)
const ALL_GROUPS = SETTINGS_TABS.flatMap((tab) => tab.groups)

/** A settings version stores the whole singleton payload, not a section wrapper. */
function versionValues(version: ContentVersion): FormValues {
  return asFormValues(version.data)
}

type SettingsTab = (typeof SETTINGS_TABS)[number]

function fieldNames(tab: SettingsTab): string[] {
  return tab.groups.flatMap((group) => group.fields.map((field) => field.name))
}

function pick(full: FormValues, names: string[]): FormValues {
  let picked: FormValues = { collection: "site-settings" }

  for (const name of names) {
    const value = getFieldValue(full, name)
    if (value !== undefined) picked = setFieldValue(picked, name, value)
  }

  return picked
}

function splitByTab(full: FormValues): Record<SettingsTabId, FormValues> {
  return Object.fromEntries(
    SETTINGS_TABS.map((tab) => [tab.id, pick(full, fieldNames(tab))]),
  ) as Record<SettingsTabId, FormValues>
}

export function SettingsScreen({ settings }: { settings: LoadedSingleton }) {
  const [active, setActive] = useState<SettingsTabId>(TAB_IDS[0] ?? "company")
  const [full, setFull] = useState(() => cloneValues(settings.values))
  const [record, setRecord] = useState(settings.record)
  const [versionId, setVersionId] = useState(settings.record.draft_version_id)
  const [meta, setMeta] = useState({
    revision: settings.record.revision,
    updatedBy: settings.record.updatedBy,
    updatedAt: settings.record.updatedAt,
  })
  const [values, setValues] = useState(() => splitByTab(settings.values))
  const [saved, setSaved] = useState(() => splitByTab(settings.values))
  const [busy, setBusy] = useState<"save" | "submit" | "publish" | "unpublish" | "restore" | null>(
    null,
  )
  const pending = busy !== null
  const [confirmPublish, setConfirmPublish] = useState(false)
  const [confirmUnpublish, setConfirmUnpublish] = useState(false)
  const inReviewEdit = useInReviewEdit()
  const { trackResult } = useActionToast()
  const { role } = useSession()
  const isAdmin = role === "admin"
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyVersions, setHistoryVersions] = useState<ContentVersionSummary[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [snapshotVersion, setSnapshotVersion] = useState<ContentVersion | null>(null)
  const [snapshotPrevious, setSnapshotPrevious] = useState<ContentVersion | null>(null)
  const [snapshotLoading, setSnapshotLoading] = useState(false)
  const [snapshotError, setSnapshotError] = useState<string | null>(null)
  const tabRefs = useRef(new Map<SettingsTabId, HTMLButtonElement>())
  const reduceMotion = useReducedMotion()
  const verticalTabs = useMediaQuery("(min-width: 1024px)")

  const dirty = SETTINGS_TABS.reduce<Record<string, boolean>>((result, tab) => {
    result[tab.id] = !isSameValues(values[tab.id], saved[tab.id])
    return result
  }, {})
  const hasDirty = SETTINGS_TABS.some((tab) => dirty[tab.id])

  async function save(): Promise<boolean> {
    if (pending) return false

    setBusy("save")

    // The unsaved-changes guard saves every dirty tab, so merge them all into
    // the single settings record rather than writing only the active tab.
    const nextFull = SETTINGS_TABS.reduce((acc, tab) => ({ ...acc, ...values[tab.id] }), full)
    const result = await trackResult(
      saveContentDraft({
        collection: "site-settings",
        id: settings.record.id,
        data: nextFull,
        expectedVersionId: versionId,
        path: "/settings",
        record,
      }),
      { pending: "Saving settings…", success: "Settings saved" },
    )

    setBusy(null)

    if (!result.ok) return false

    inReviewEdit.reset()
    setFull(nextFull)
    setRecord(result.data)
    setVersionId(result.data.draft_version_id)
    setMeta({
      revision: result.data.revision,
      updatedBy: result.data.updatedBy,
      updatedAt: result.data.updatedAt,
    })
    setSaved(splitByTab(nextFull))

    return true
  }

  async function submitForReview() {
    if (pending) return

    if (hasDirty && !(await save())) return

    setBusy("submit")

    const result = await trackResult(
      submitContentRecord({
        collection: "site-settings",
        id: settings.record.id,
        path: "/settings",
      }),
      { pending: "Sending settings for review…", success: "Settings sent for review" },
    )

    setBusy(null)

    if (!result.ok) return

    inReviewEdit.reset()
    setRecord(result.data)
    setMeta({
      revision: result.data.revision,
      updatedBy: result.data.updatedBy,
      updatedAt: result.data.updatedAt,
    })
  }

  async function publish() {
    if (pending) return

    if (hasDirty && !(await save())) return

    setBusy("publish")

    const result = await trackResult(
      publishContentRecord({
        collection: "site-settings",
        id: settings.record.id,
        path: "/settings",
      }),
      { pending: "Publishing settings…", success: "Settings published" },
    )

    setBusy(null)
    setConfirmPublish(false)

    if (!result.ok) return

    inReviewEdit.reset()
    setRecord(result.data)
    setMeta({
      revision: result.data.revision,
      updatedBy: result.data.updatedBy,
      updatedAt: result.data.updatedAt,
    })
  }

  async function unpublish() {
    if (pending) return

    setBusy("unpublish")

    const result = await trackResult(
      unpublishContentRecord({
        collection: "site-settings",
        id: settings.record.id,
        path: "/settings",
      }),
      { pending: "Unpublishing settings…", success: "Settings unpublished" },
    )

    setBusy(null)
    setConfirmUnpublish(false)

    if (!result.ok) return

    inReviewEdit.reset()
    const nextRecord = result.data.record
    const nextValues = asFormValues(result.data.values)

    setRecord(nextRecord)
    setVersionId(nextRecord.draft_version_id)
    setFull(nextValues)
    setValues(splitByTab(nextValues))
    setSaved(splitByTab(nextValues))
    setMeta({
      revision: nextRecord.revision,
      updatedBy: nextRecord.updatedBy,
      updatedAt: nextRecord.updatedAt,
    })
  }

  function discard() {
    setValues((current) => {
      const next = { ...current }
      for (const tab of SETTINGS_TABS) next[tab.id] = cloneValues(saved[tab.id])
      return next
    })
  }

  async function openHistory() {
    setHistoryOpen(true)
    setHistoryLoading(true)
    setHistoryError(null)

    const result = await loadContentVersions({
      collection: "site-settings",
      id: settings.record.id,
    })

    setHistoryLoading(false)

    if (!result.ok) {
      setHistoryVersions([])
      setHistoryError(result.message)
      return
    }

    setHistoryVersions(result.data)
  }

  async function openVersion(versionId: string) {
    setHistoryOpen(false)
    setSnapshotVersion(null)
    setSnapshotPrevious(null)
    setSnapshotError(null)
    setSnapshotLoading(true)

    const summary = historyVersions.find((version) => version.id === versionId)
    const previousSummary = historyVersions
      .filter((version) => summary && version.version_number < summary.version_number)
      .sort((left, right) => right.version_number - left.version_number)[0]

    const [result, previousResult] = await Promise.all([
      loadContentVersion({ collection: "site-settings", id: settings.record.id, versionId }),
      previousSummary
        ? loadContentVersion({
            collection: "site-settings",
            id: settings.record.id,
            versionId: previousSummary.id,
          })
        : Promise.resolve(null),
    ])

    setSnapshotLoading(false)

    if (!result.ok) {
      setSnapshotError(result.message)
      return
    }

    setSnapshotVersion(result.data)
    setSnapshotPrevious(previousResult?.ok ? previousResult.data : null)
  }

  function closeVersion() {
    setSnapshotVersion(null)
    setSnapshotPrevious(null)
    setSnapshotError(null)
    setSnapshotLoading(false)
  }

  function backFromVersion() {
    closeVersion()
    setHistoryOpen(true)
  }

  async function restore(versionId: string) {
    if (pending) return

    setBusy("restore")

    const result = await trackResult(
      rollbackContentRecord({
        collection: "site-settings",
        id: settings.record.id,
        versionId,
        path: "/settings",
      }),
      { pending: "Restoring settings version…", success: "Settings version restored" },
    )

    setBusy(null)

    if (!result.ok) return

    inReviewEdit.reset()
    const nextRecord = result.data.record
    const nextValues = asFormValues(result.data.values)

    setRecord(nextRecord)
    setVersionId(nextRecord.draft_version_id)
    setFull(nextValues)
    setValues(splitByTab(nextValues))
    setSaved(splitByTab(nextValues))
    setMeta({
      revision: nextRecord.revision,
      updatedBy: nextRecord.updatedBy,
      updatedAt: nextRecord.updatedAt,
    })
    setHistoryOpen(false)
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, id: SettingsTabId) {
    const index = TAB_IDS.indexOf(id)
    const forwardKey = verticalTabs ? "ArrowDown" : "ArrowRight"
    const backwardKey = verticalTabs ? "ArrowUp" : "ArrowLeft"
    let nextIndex: number | null = null

    if (event.key === forwardKey) {
      nextIndex = (index + 1) % TAB_IDS.length
    } else if (event.key === backwardKey) {
      nextIndex = (index - 1 + TAB_IDS.length) % TAB_IDS.length
    } else if (event.key === "Home") {
      nextIndex = 0
    } else if (event.key === "End") {
      nextIndex = TAB_IDS.length - 1
    } else {
      return
    }

    event.preventDefault()
    const nextId = TAB_IDS[nextIndex]
    setActive(nextId)
    tabRefs.current.get(nextId)?.focus()
  }

  const activeTab = SETTINGS_TABS.find((tab) => tab.id === active) ?? SETTINGS_TABS[0]
  const state = contentState(record)

  return (
    <div className="mx-auto flex h-full min-h-0 w-full flex-col lg:overflow-hidden">
      <PageHeader
        title="Site settings"
        description="Company, contact, registration, opening hours, footer and SEO defaults."
        badge={contentStateLabel(state)}
        badgeTone={CONTENT_STATE_TONES[state]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <EditorActionBar
              dirty={hasDirty}
              pending={pending}
              saving={busy === "save"}
              onDiscard={discard}
              onSave={save}
            />
            {!isAdmin && state !== "published" && record.draft_state !== "in_review" ? (
              <Button
                type="button"
                variant="warning"
                disabled={pending}
                onClick={() => void submitForReview()}
              >
                <Send aria-hidden="true" className="size-4" />
                {busy === "submit" ? "Submitting…" : "Submit for review"}
              </Button>
            ) : null}
            {isAdmin && state !== "published" ? (
              <Button
                type="button"
                variant="success"
                disabled={pending}
                onClick={() => setConfirmPublish(true)}
              >
                <Globe2 aria-hidden="true" className="size-4" />
                Publish site settings
              </Button>
            ) : null}
            {isAdmin && record.published_version_id !== null ? (
              <Button
                type="button"
                variant="destructive"
                disabled={pending || hasDirty}
                title={hasDirty ? "Save or discard your changes first" : undefined}
                onClick={() => setConfirmUnpublish(true)}
              >
                <EyeOff aria-hidden="true" className="size-4" />
                Unpublish
              </Button>
            ) : null}
          </div>
        }
        footer={
          <RevisionHistoryButton
            revision={meta.revision}
            updatedBy={meta.updatedBy}
            updatedAt={meta.updatedAt}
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
              aria-label="Site settings"
              aria-orientation={verticalTabs ? "vertical" : "horizontal"}
              className="flex w-max gap-1 rounded-full border border-border/60 bg-card p-1 shadow-card lg:w-full lg:flex-col lg:rounded-3xl lg:p-2"
            >
              <LayoutGroup id="settings-tabs">
                {SETTINGS_TABS.map((tab) => {
                  const selected = active === tab.id

                  return (
                    <button
                      key={tab.id}
                      ref={(node) => {
                        if (node) tabRefs.current.set(tab.id, node)
                        else tabRefs.current.delete(tab.id)
                      }}
                      id={`settings-tab-${tab.id}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls={`settings-panel-${tab.id}`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setActive(tab.id)}
                      onKeyDown={(event) => handleTabKeyDown(event, tab.id)}
                      className={cn(
                        "relative cursor-pointer rounded-full px-4 py-2.5 text-left text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 lg:w-full",
                        selected
                          ? "text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {selected ? <TabIndicator layoutId="settings-tab-pill" /> : null}
                      <span className="relative z-10">{tab.title}</span>
                      {dirty[tab.id] ? (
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
          {activeTab.description ? (
            <p className="mb-6 max-w-[62ch] text-sm text-pretty text-muted-foreground">
              {activeTab.description}
            </p>
          ) : null}
          <motion.div
            key={active}
            role="tabpanel"
            id={`settings-panel-${active}`}
            aria-labelledby={`settings-tab-${active}`}
            tabIndex={0}
            initial={reduceMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.16, ease: "easeOut" }}
            className="outline-none"
          >
            <FieldGroupForm
              groups={activeTab.groups}
              values={values[active]}
              baselineValues={saved[active]}
              idPrefix={`settings-${active}`}
              onChange={(next) => {
                const tab = active
                inReviewEdit.intercept(
                  record.id,
                  record.draft_state === "in_review",
                  next,
                  (value) => setValues((current) => ({ ...current, [tab]: value })),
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

      <UnsavedChangesGuard dirty={hasDirty} onSave={save} />

      <ConfirmDialog
        open={confirmPublish}
        onOpenChange={setConfirmPublish}
        title="Publish site settings?"
        description={
          hasDirty
            ? "This publishes every site settings tab: Company, Contact, Registration, Opening hours, Footer and SEO defaults. Your unsaved changes are saved first."
            : "This publishes every site settings tab: Company, Contact, Registration, Opening hours, Footer and SEO defaults."
        }
        confirmLabel="Publish site settings"
        pendingLabel="Publishing…"
        pending={busy === "publish"}
        confirmIcon={Globe2}
        destructive={false}
        onConfirm={publish}
      />

      <ConfirmDialog
        open={confirmUnpublish}
        onOpenChange={setConfirmUnpublish}
        title="Unpublish site settings?"
        description="The whole site settings record leaves the public site until you publish it again. A draft copy of every tab is kept."
        confirmLabel="Unpublish site settings"
        pendingLabel="Unpublishing…"
        pending={pending}
        confirmIcon={EyeOff}
        onConfirm={unpublish}
      />

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Site settings version history</DialogTitle>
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
              publishedVersionId={record.published_version_id}
              draftVersionId={record.draft_version_id}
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

      <Dialog
        open={snapshotLoading || snapshotVersion !== null || snapshotError !== null}
        onOpenChange={(next) => {
          if (!next) closeVersion()
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {snapshotVersion ? `Version ${snapshotVersion.version_number}` : "Version snapshot"}
            </DialogTitle>
            <DialogDescription>
              {snapshotVersion
                ? `${snapshotVersion.created_by?.name ?? "Unknown"} · ${formatDateTime(snapshotVersion.created_at)}. Read-only.`
                : "Read-only snapshot of the saved version."}
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[min(65vh,32rem)] overflow-y-auto rounded-2xl bg-card">
            {snapshotLoading ? (
              <p className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                Loading snapshot…
              </p>
            ) : snapshotError ? (
              <InlineAlert className="m-4">{snapshotError}</InlineAlert>
            ) : snapshotVersion ? (
              <fieldset disabled className="min-w-0">
                <FieldGroupForm
                  groups={ALL_GROUPS}
                  values={versionValues(snapshotVersion)}
                  previousValues={snapshotPrevious ? versionValues(snapshotPrevious) : undefined}
                  idPrefix={`settings-version-${snapshotVersion.version_number}`}
                  onChange={() => {}}
                  embedded
                />
              </fieldset>
            ) : null}
          </div>

          <DialogFooter className="sm:justify-between">
            <Button type="button" variant="ghost" onClick={backFromVersion}>
              Back
            </Button>
            <Button type="button" variant="ghost" onClick={closeVersion}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
