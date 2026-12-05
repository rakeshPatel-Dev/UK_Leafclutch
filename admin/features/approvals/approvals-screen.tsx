"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import {
  BadgeCheck,
  ChevronDown,
  ExternalLink,
  FileText,
  FolderOpen,
  ShieldCheck,
  ShieldOff,
  X,
} from "lucide-react"
import { useState } from "react"
import { Chip } from "@/components/shared/chip"
import { DatePicker } from "@/components/shared/date-picker"
import { useSession } from "@/components/providers/session-provider"
import { EmptyState } from "@/components/shared/empty-state"
import { ExpiryMeter } from "@/components/shared/expiry-meter"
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
import { RecordPickerDialog } from "@/features/content/record-picker-dialog"
import { useActionToast } from "@/hooks/use-action-toast"
import { recordApproval, revokeApprovalAction } from "@/lib/actions/approvals"
import type { ApprovalTarget } from "@/lib/api/approvals"
import type { Approval, ApprovalCreate, Media } from "@/lib/api/types"
import { daysLeft, formatDate, londonToday } from "@/lib/time"
import { toneSoft, type Tone } from "@/lib/tone"
import { cn } from "@/lib/utils"

const FILTERS = [
  { value: "all", label: "All" },
  { value: "Active", label: "Active" },
  { value: "Not active", label: "Not active" },
  { value: "Revoked", label: "Revoked" },
] as const

/**
 * `active` is computed by the API with the Europe/London civil-date rule, so the
 * screen only has to separate a live approval from a lapsed or revoked one.
 */
function approvalState(approval: Approval): { label: string; tone: Tone } {
  if (approval.revoked_at) return { label: "Revoked", tone: "neutral" }
  if (approval.active) return { label: "Active", tone: "success" }
  return { label: "Not active", tone: "warning" }
}

export function ApprovalsScreen({
  approvals: initialApprovals,
  targets,
  evidence,
  initialRecordId,
}: {
  approvals: Approval[]
  targets: ApprovalTarget[]
  evidence: Media[]
  initialRecordId?: string
}) {
  const [approvals, setApprovals] = useState<Approval[]>(initialApprovals)
  const [filter, setFilter] = useState<string>("all")
  const [open, setOpen] = useState(false)
  const [picker, setPicker] = useState<"target" | "evidence" | null>(null)
  const [targetId, setTargetId] = useState(() =>
    targets.some((entry) => entry.id === initialRecordId) ? (initialRecordId ?? "") : "",
  )
  const [evidenceId, setEvidenceId] = useState("")
  const [approvedBy, setApprovedBy] = useState("")
  const [approvedOn, setApprovedOn] = useState("")
  const [expiresOn, setExpiresOn] = useState("")
  const [selected, setSelected] = useState<Approval | null>(null)
  const [confirmRevoke, setConfirmRevoke] = useState<Approval | null>(null)
  const [pending, setPending] = useState(false)
  const { trackResult } = useActionToast()
  const reduceMotion = useReducedMotion()
  const { role } = useSession()
  const isAdmin = role === "admin"

  const targetByVersion = new Map<string, ApprovalTarget>()
  for (const target of targets) {
    for (const versionId of target.versionIds) targetByVersion.set(versionId, target)
  }

  const evidenceById = new Map(evidence.map((record) => [record.id, record]))
  const target = targets.find((entry) => entry.id === targetId)
  const chosenEvidence = evidenceById.get(evidenceId)
  const rows = approvals.map((approval) => {
    const versionId = approval.project_version_id ?? approval.proof_item_version_id ?? ""
    const record = targetByVersion.get(versionId)

    return {
      approval,
      title: record?.title ?? "Older version",
      kind: approval.project_version_id ? "Project" : "Proof item",
      state: approvalState(approval),
      days: approval.revoked_at ? null : daysLeft(approval.expires_on),
    }
  })
  const visible = rows.filter((row) => filter === "all" || row.state.label === filter)
  const filterCounts = Object.fromEntries(
    FILTERS.map((option) => [
      option.value,
      option.value === "all"
        ? rows.length
        : rows.filter((row) => row.state.label === option.value).length,
    ]),
  )
  const selectedEvidence = selected ? evidenceById.get(selected.evidence_media_id) : undefined

  const expiresBeforeStart = Boolean(expiresOn) && expiresOn < approvedOn
  const canSubmit =
    Boolean(target) &&
    Boolean(chosenEvidence) &&
    approvedBy.trim().length > 0 &&
    approvedOn.length > 0 &&
    !expiresBeforeStart &&
    !pending

  function resetForm() {
    setTargetId("")
    setEvidenceId("")
    setApprovedBy("")
    setApprovedOn(londonToday())
    setExpiresOn("")
  }

  async function submit() {
    if (!target || !canSubmit) return

    setPending(true)

    const common = {
      approved_by: approvedBy.trim(),
      approved_on: approvedOn,
      expires_on: expiresOn || null,
      evidence_media_id: evidenceId,
    }
    const approval: ApprovalCreate =
      target.collection === "projects"
        ? { ...common, project_version_id: target.versionId, proof_item_version_id: null }
        : { ...common, project_version_id: null, proof_item_version_id: target.versionId }
    const result = await trackResult(recordApproval({ approval, path: "/approvals" }), {
      pending: `Recording approval for ${target.title}…`,
      success: `Approval recorded for ${target.title}`,
    })

    setPending(false)

    if (!result.ok) return

    setApprovals((current) => [result.data, ...current])
    setOpen(false)
    resetForm()
  }

  async function revoke() {
    if (!confirmRevoke || pending) return

    setPending(true)

    const versionId = confirmRevoke.project_version_id ?? confirmRevoke.proof_item_version_id ?? ""
    const title = targetByVersion.get(versionId)?.title ?? "target"
    const result = await trackResult(
      revokeApprovalAction({ id: confirmRevoke.id, path: "/approvals" }),
      { pending: `Revoking approval for ${title}…`, success: `Approval revoked for ${title}` },
    )
    const revoked = confirmRevoke
    setPending(false)
    setConfirmRevoke(null)

    if (!result.ok) return

    setApprovals((current) =>
      current.map((entry) => (entry.id === revoked.id ? result.data : entry)),
    )
  }

  return (
    <div className="mx-auto flex w-full flex-col">
      <PageHeader
        title="Client approvals"
        description="Written permission to publish a project or a proof item. Publishing needs an active approval on the exact version."
        actions={
          isAdmin ? (
            <Button
              type="button"
              onClick={() => {
                resetForm()
                setOpen(true)
              }}
            >
              <ShieldCheck aria-hidden="true" className="size-4" />
              Record approval
            </Button>
          ) : undefined
        }
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((option) => (
            <FilterPill
              key={option.value}
              active={filter === option.value}
              layoutId="approval-status-pill"
              reduceMotion={reduceMotion}
              count={filterCounts[option.value]}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </FilterPill>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={BadgeCheck}
          title={approvals.length === 0 ? "No approvals recorded" : "Nothing matches that filter"}
          description={
            approvals.length === 0
              ? "Record a client approval before publishing a project or proof item."
              : "Try another status."
          }
          className="mt-6"
          action={
            approvals.length > 0 ? (
              <Button type="button" variant="outline" onClick={() => setFilter("all")}>
                <X aria-hidden="true" className="size-4" />
                Clear filter
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[240px]">Record</TableHead>
                <TableHead className="w-[110px]">Type</TableHead>
                <TableHead className="w-[170px]">Client contact</TableHead>
                <TableHead className="w-[210px]">Window</TableHead>
                <TableHead className="w-[150px]">Days left</TableHead>
                <TableHead className="w-[180px]">Evidence</TableHead>
                <TableHead className="w-[120px]">State</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence initial={false} mode="popLayout">
                {visible.map((row) => (
                  <motion.tr
                    key={row.approval.id}
                    layout={!reduceMotion}
                    initial={reduceMotion ? false : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                    transition={{
                      duration: reduceMotion ? 0.12 : 0.2,
                      ease: reduceMotion ? "easeOut" : [0.16, 1, 0.3, 1],
                    }}
                    className="border-b border-border/70 transition-colors hover:bg-muted/40"
                  >
                    <TableCell className="max-w-[240px] truncate font-medium">
                      {row.title}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{row.kind}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.approval.approved_by}
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {formatDate(row.approval.approved_on)} →{" "}
                      {formatDate(row.approval.expires_on, "No expiry")}
                    </TableCell>
                    <TableCell>
                      {row.approval.revoked_at ? (
                        <span className="text-sm text-muted-foreground">—</span>
                      ) : (
                        <ExpiryMeter days={row.days} />
                      )}
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => setSelected(row.approval)}
                        className="inline-flex max-w-[180px] items-center gap-1.5 truncate rounded-sm text-left text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/40"
                      >
                        <FileText aria-hidden="true" className="size-4 shrink-0" />
                        <span className="truncate">
                          {evidenceById.get(row.approval.evidence_media_id)?.original_filename ??
                            "Evidence removed"}
                        </span>
                      </button>
                    </TableCell>
                    <TableCell>
                      <Chip tone={row.state.tone} dot>
                        {row.state.label}
                      </Chip>
                    </TableCell>
                    <TableCell>
                      {isAdmin && !row.approval.revoked_at ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={pending}
                          onClick={() => setConfirmRevoke(row.approval)}
                        >
                          <ShieldOff aria-hidden="true" className="size-4" />
                          Revoke
                        </Button>
                      ) : null}
                    </TableCell>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </TableBody>
          </Table>
        </div>
      )}

      <Sheet
        open={selected !== null}
        onOpenChange={(next) => {
          if (!next) setSelected(null)
        }}
      >
        <SheetContent className="data-[side=right]:sm:max-w-[480px]">
          {selected ? (
            <>
              <SheetHeader>
                <SheetTitle className="truncate pr-8">Client approval</SheetTitle>
                <SheetDescription>
                  {formatDate(selected.approved_on)} →{" "}
                  {formatDate(selected.expires_on, "No expiry")}
                </SheetDescription>
              </SheetHeader>
              <div className="min-h-0 flex-1 overflow-y-auto px-4">
                <dl className="grid gap-4 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Approved by</dt>
                    <dd className="mt-0.5 font-medium">{selected.approved_by}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Status</dt>
                    <dd className="mt-1">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm",
                          toneSoft[approvalState(selected).tone],
                        )}
                      >
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                        {approvalState(selected).label}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Evidence</dt>
                    <dd className="mt-1 flex items-center gap-2 font-medium">
                      <FileText aria-hidden="true" className="size-4 text-muted-foreground" />
                      {selectedEvidence?.original_filename ?? "Evidence removed"}
                    </dd>
                    {selectedEvidence ? (
                      <p className="mt-1 text-muted-foreground">
                        {selectedEvidence.mime_type} ·{" "}
                        {Math.round(selectedEvidence.byte_size / 1000)} kB · uploaded{" "}
                        {formatDate(selectedEvidence.created_at)}
                      </p>
                    ) : null}
                    {selectedEvidence ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        nativeButton={false}
                        className="mt-3"
                        render={
                          <a
                            href={`/api/admin/media/${selectedEvidence.id}/file`}
                            target="_blank"
                            rel="noreferrer"
                          />
                        }
                      >
                        <ExternalLink aria-hidden="true" className="size-4" />
                        Open evidence
                      </Button>
                    ) : null}
                  </div>
                </dl>
                <p className="mt-6 rounded-lg bg-muted/40 p-4 text-sm text-pretty text-muted-foreground">
                  The permission is stored privately and opens through a short-lived signed link.
                </p>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Record a client approval</DialogTitle>
            <DialogDescription>
              One active approval per version. Recording a new one revokes the previous record.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="approval-target">Record</Label>
              <Button
                id="approval-target"
                type="button"
                variant="outline"
                aria-haspopup="dialog"
                className="w-full justify-between px-4 font-normal"
                onClick={() => setPicker("target")}
              >
                <FolderOpen aria-hidden="true" className="size-4" />
                <span className={cn("truncate", !target && "text-muted-foreground")}>
                  {target?.title ?? "Choose a project or proof item"}
                </span>
                <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="approval-by">Client contact</Label>
                <Input
                  id="approval-by"
                  value={approvedBy}
                  maxLength={120}
                  placeholder="Who gave the permission"
                  onChange={(event) => setApprovedBy(event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="approval-on">Approved on</Label>
                <DatePicker id="approval-on" value={approvedOn} onChange={setApprovedOn} />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="approval-expires">Expires on</Label>
              <DatePicker
                id="approval-expires"
                value={expiresOn}
                min={approvedOn || undefined}
                onChange={setExpiresOn}
              />
              <p className="text-sm text-pretty text-muted-foreground">
                Leave empty when the permission has no expiry.
              </p>
              {expiresBeforeStart ? (
                <p role="alert" className="text-sm text-destructive">
                  The expiry cannot be before the approval date.
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="approval-evidence">Evidence</Label>
              <Button
                id="approval-evidence"
                type="button"
                variant="outline"
                aria-haspopup="dialog"
                className="w-full justify-between px-4 font-normal"
                onClick={() => setPicker("evidence")}
              >
                <FileText aria-hidden="true" className="size-4" />
                <span className={cn("truncate", !chosenEvidence && "text-muted-foreground")}>
                  {chosenEvidence?.original_filename ?? "Choose a private file"}
                </span>
                <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              </Button>
              <p className="text-sm text-pretty text-muted-foreground">
                The signed permission or email, stored privately. Upload it in the media library
                first.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" disabled={pending} onClick={() => setOpen(false)}>
              <X aria-hidden="true" className="size-4" />
              Cancel
            </Button>
            <Button type="button" disabled={!canSubmit} onClick={submit}>
              <ShieldCheck aria-hidden="true" className="size-4" />
              {pending ? "Recording…" : "Record approval"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <RecordPickerDialog
        open={picker === "target"}
        onOpenChange={(next) => setPicker(next ? "target" : null)}
        mode="single"
        title="Choose a record"
        description="Approvals attach to the current draft version."
        items={targets.map((entry) => ({
          id: entry.id,
          title: entry.title,
          meta: entry.meta || (entry.collection === "projects" ? "Project" : "Proof item"),
          group: entry.collection === "projects" ? "Projects" : "Proof items",
        }))}
        selectedIds={targetId ? [targetId] : []}
        onChoose={setTargetId}
        noun="record"
        searchPlaceholder="Search projects and proof"
      />

      <RecordPickerDialog
        open={picker === "evidence"}
        onOpenChange={(next) => setPicker(next ? "evidence" : null)}
        mode="single"
        title="Choose the evidence file"
        description="Only private files can be attached."
        items={evidence.map((record) => ({
          id: record.id,
          title: record.original_filename,
          meta: record.mime_type,
          group: record.mime_type.split("/")[1]?.toUpperCase() ?? "File",
        }))}
        selectedIds={evidenceId ? [evidenceId] : []}
        onChoose={setEvidenceId}
        noun="file"
        searchPlaceholder="Search private files"
        emptyMessage="Upload the permission in the media library, then try again."
      />

      <Dialog
        open={confirmRevoke !== null}
        onOpenChange={(next) => {
          if (!next) setConfirmRevoke(null)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Revoke this approval?</DialogTitle>
            <DialogDescription>
              The public item hides on the next read, and publishing needs a new approval.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => setConfirmRevoke(null)}
            >
              <X aria-hidden="true" className="size-4" />
              Cancel
            </Button>
            <Button type="button" variant="destructive" disabled={pending} onClick={revoke}>
              <ShieldOff aria-hidden="true" className="size-4" />
              {pending ? "Revoking…" : "Revoke"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
