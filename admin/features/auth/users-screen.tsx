"use client"

import { KeyRound, Plus, Search, ShieldOff, UserPlus } from "lucide-react"
import { motion, useReducedMotion } from "framer-motion"
import { useState, type ReactNode } from "react"
import { useSession } from "@/components/providers/session-provider"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { ViewTabs } from "@/components/shared/view-tabs"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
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
import { INVITE_FIELDS, USER_FIELDS } from "@/config/user-fields"
import { FieldGroupForm } from "@/features/content/field-group-form"
import {
  inviteUser,
  resendInviteAction,
  resetUserMfaAction,
  resetUserPasswordAction,
  revokeInviteAction,
  saveUser,
} from "@/lib/actions/users"
import type { AdminInvite, AdminUser } from "@/lib/api/types"
import { asBoolean, asString, cloneValues, isSameValues } from "@/lib/forms"
import type { FormValues } from "@/lib/types/forms"
import { cn } from "@/lib/utils"

const VIEWS = [
  { id: "staff", label: "Staff" },
  { id: "invites", label: "Invites" },
] as const

type View = (typeof VIEWS)[number]["id"]

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "Europe/London",
})

function formatDate(iso: string | null | undefined): string {
  return iso ? dateFormat.format(new Date(iso)) : "Never"
}

function toValues(record: AdminUser): FormValues {
  return { role: record.role, disabled: Boolean(record.disabled_at) }
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm",
        className,
      )}
    >
      {children}
    </span>
  )
}

export function UsersScreen({
  users: initialUsers,
  invites: initialInvites,
}: {
  users: AdminUser[]
  invites: AdminInvite[]
}) {
  const [view, setView] = useState<View>("staff")
  const [staff, setStaff] = useState<AdminUser[]>(initialUsers)
  const [drafts, setDrafts] = useState<Record<string, FormValues>>(() =>
    Object.fromEntries(initialUsers.map((record) => [record.id, toValues(record)])),
  )
  const [saved, setSaved] = useState<Record<string, FormValues>>(() =>
    Object.fromEntries(initialUsers.map((record) => [record.id, toValues(record)])),
  )
  const [activeId, setActiveId] = useState<string | null>(null)
  const [invites, setInvites] = useState<AdminInvite[]>(initialInvites)
  const [inviteDraft, setInviteDraft] = useState<FormValues>({
    name: "",
    email: "",
    role: "Editor",
  })
  const [inviteOpen, setInviteOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmSecurity, setConfirmSecurity] = useState<"password" | "mfa" | null>(null)
  const [confirmInvite, setConfirmInvite] = useState<{
    action: "resend" | "revoke"
    invite: AdminInvite
  } | null>(null)
  const reduceMotion = useReducedMotion()
  const { id: sessionId } = useSession()

  const active = staff.find((record) => record.id === activeId)
  const values = active ? drafts[active.id] : {}
  const dirty = Boolean(active) && !isSameValues(values, saved[active?.id ?? ""])
  const search = query.trim().toLowerCase()

  const visibleStaff = staff.filter((record) => {
    const haystack = `${record.name} ${record.email}`.toLowerCase()
    return search.length === 0 || haystack.includes(search)
  })
  const visibleInvites = invites.filter((record) => {
    const haystack = `${record.name} ${record.email}`.toLowerCase()
    return search.length === 0 || haystack.includes(search)
  })

  function select(id: string) {
    setActiveId(id)
    setError(null)
    setNotice(null)
  }

  async function save() {
    if (!active || pending) return

    setPending(true)
    setError(null)
    setNotice(null)

    const result = await saveUser({
      id: active.id,
      patch: {
        role: asString(values.role) === "Admin" ? "Admin" : "Editor",
        disabled: asBoolean(values.disabled),
      },
      path: "/users",
    })

    setPending(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setStaff((current) =>
      current.map((record) => (record.id === result.data.id ? result.data : record)),
    )
    setSaved((current) => ({ ...current, [active.id]: cloneValues(values) }))
  }

  function discard() {
    if (!active) return
    setDrafts((current) => ({ ...current, [active.id]: cloneValues(saved[active.id]) }))
  }

  async function runSecurity() {
    if (!active || !confirmSecurity || pending) return

    const kind = confirmSecurity
    setPending(true)
    setError(null)
    setNotice(null)

    const result =
      kind === "password"
        ? await resetUserPasswordAction({ id: active.id, path: "/users" })
        : await resetUserMfaAction({ id: active.id, path: "/users" })

    setPending(false)
    setConfirmSecurity(null)

    if (!result.ok) {
      setError(result.message)
      return
    }

    if (kind === "password") {
      setNotice(`A password reset link was sent to ${active.email}.`)
      return
    }

    setStaff((current) =>
      current.map((record) =>
        record.id === active.id ? { ...record, mfa_enrolled_at: null } : record,
      ),
    )
    setNotice(`${active.name} will enrol a new authenticator at their next sign-in.`)
  }

  async function runInvite() {
    if (!confirmInvite || pending) return

    const { action, invite } = confirmInvite
    setPending(true)
    setError(null)
    setNotice(null)

    const result =
      action === "resend"
        ? await resendInviteAction({ id: invite.id, path: "/users" })
        : await revokeInviteAction({ id: invite.id, path: "/users" })

    setPending(false)
    setConfirmInvite(null)

    if (!result.ok) {
      setError(result.message)
      return
    }

    if (action === "resend") {
      setNotice(`The invitation was sent to ${invite.email} again.`)
      return
    }

    setInvites((current) => current.filter((record) => record.id !== invite.id))
    setNotice(`The invitation to ${invite.email} was revoked.`)
  }

  async function sendInvite() {
    const name = asString(inviteDraft.name).trim()
    const email = asString(inviteDraft.email).trim()
    if (!name || !email || pending) return

    setPending(true)
    setError(null)

    const result = await inviteUser({
      invite: {
        name,
        email,
        role: asString(inviteDraft.role) === "Admin" ? "Admin" : "Editor",
      },
      path: "/users",
    })

    setPending(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setInvites((current) => [
      {
        id: result.data.id,
        name: result.data.name,
        email: result.data.email,
        role: result.data.role,
        expires_at: result.data.expires_at,
        created_at: result.data.created_at,
        invited_by: null,
      },
      ...current,
    ])
    setInviteDraft({ name: "", email: "", role: "Editor" })
    setInviteOpen(false)
  }

  const canInvite =
    asString(inviteDraft.name).trim().length > 0 && asString(inviteDraft.email).trim().length > 0

  return (
    <div className="mx-auto flex w-full flex-col">
      <PageHeader
        title="Users"
        description="Staff accounts, their access, and pending invitations."
        actions={
          <Button
            type="button"
            onClick={() => {
              setInviteDraft({ name: "", email: "", role: "Editor" })
              setInviteOpen(true)
            }}
          >
            <Plus aria-hidden="true" className="size-4" />
            New invite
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

      {notice ? (
        <p
          role="status"
          className="mt-4 rounded-2xl bg-success/10 px-4 py-3 text-sm text-pretty text-success"
        >
          {notice}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <ViewTabs
          label="User views"
          views={VIEWS}
          value={view}
          onChange={(next) => {
            setView(next as View)
            setQuery("")
          }}
          panelIdPrefix="users-panel"
          counts={{ staff: staff.length, invites: invites.length }}
        />
        <div className="relative w-full max-w-xs">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={query}
            aria-label={view === "staff" ? "Search staff" : "Search invites"}
            placeholder={view === "staff" ? "Search staff" : "Search invites"}
            className="pl-10"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>

      <motion.div
        key={view}
        initial={reduceMotion ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.16, ease: "easeOut" }}
        className="min-h-0"
      >
        <div
          role="tabpanel"
          id="users-panel-staff"
          aria-labelledby="view-tab-staff"
          hidden={view !== "staff"}
          className="mt-6"
        >
          {visibleStaff.length === 0 ? (
            <EmptyState
              icon={Search}
              tone="neutral"
              title="No staff match"
              description="Try another name or email."
            />
          ) : (
            <div className="overflow-hidden rounded-[20px] bg-card shadow-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[280px]">Staff</TableHead>
                    <TableHead className="w-[120px]">Role</TableHead>
                    <TableHead className="w-[130px]">MFA</TableHead>
                    <TableHead className="w-[150px]">Added</TableHead>
                    <TableHead className="w-[130px]">Status</TableHead>
                    <TableHead className="w-20" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleStaff.map((record) => {
                    const draft = drafts[record.id]
                    const disabled = asBoolean(draft?.disabled)
                    const role = asString(draft?.role, record.role)

                    return (
                      <TableRow
                        key={record.id}
                        className="cursor-pointer"
                        onClick={() => select(record.id)}
                      >
                        <TableCell>
                          <span className="flex items-center gap-3">
                            <Avatar size="sm">
                              <AvatarFallback>{initials(record.name)}</AvatarFallback>
                            </Avatar>
                            <span className="min-w-0">
                              <span className="block truncate text-[15px] font-medium">
                                {record.name}
                                {record.id === sessionId ? (
                                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                                    You
                                  </span>
                                ) : null}
                              </span>
                              <span className="block truncate text-sm text-muted-foreground">
                                {record.email}
                              </span>
                            </span>
                          </span>
                        </TableCell>
                        <TableCell>
                          <Chip
                            className={
                              role === "Admin"
                                ? "border-primary/20 bg-primary/10 text-primary"
                                : "border-border bg-muted text-muted-foreground"
                            }
                          >
                            {role}
                          </Chip>
                        </TableCell>
                        <TableCell>
                          <Chip
                            className={
                              record.mfa_enrolled_at
                                ? "border-success/20 bg-success/10 text-success"
                                : "border-warning/20 bg-warning/10 text-warning"
                            }
                          >
                            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                            {record.mfa_enrolled_at ? "Enrolled" : "Not enrolled"}
                          </Chip>
                        </TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">
                          {formatDate(record.created_at)}
                        </TableCell>
                        <TableCell>
                          <Chip
                            className={
                              disabled
                                ? "border-destructive/20 bg-destructive/10 text-destructive"
                                : "border-success/20 bg-success/10 text-success"
                            }
                          >
                            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                            {disabled ? "Disabled" : "Active"}
                          </Chip>
                        </TableCell>
                        <TableCell>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={(event) => {
                              event.stopPropagation()
                              select(record.id)
                            }}
                          >
                            Open
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        <div
          role="tabpanel"
          id="users-panel-invites"
          aria-labelledby="view-tab-invites"
          hidden={view !== "invites"}
          className="mt-6"
        >
          {visibleInvites.length === 0 ? (
            <EmptyState
              icon={UserPlus}
              tone="info"
              title={invites.length === 0 ? "No pending invites" : "No invites match"}
              description={
                invites.length === 0
                  ? "Invite a colleague and they will receive a link to set a password."
                  : "Try another name or email."
              }
              action={
                invites.length === 0 ? (
                  <Button type="button" onClick={() => setInviteOpen(true)}>
                    <Plus aria-hidden="true" className="size-4" />
                    New invite
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-hidden rounded-[20px] bg-card shadow-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[280px]">Invitee</TableHead>
                    <TableHead className="w-[120px]">Role</TableHead>
                    <TableHead className="w-[150px]">Invited</TableHead>
                    <TableHead className="w-[150px]">Expires</TableHead>
                    <TableHead className="w-[180px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleInvites.map((invite) => (
                    <TableRow key={invite.id}>
                      <TableCell>
                        <span className="block truncate text-[15px] font-medium">
                          {invite.name}
                        </span>
                        <span className="block truncate text-sm text-muted-foreground">
                          {invite.email}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Chip
                          className={
                            invite.role === "Admin"
                              ? "border-primary/20 bg-primary/10 text-primary"
                              : "border-border bg-muted text-muted-foreground"
                          }
                        >
                          {invite.role}
                        </Chip>
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {formatDate(invite.created_at)}
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {formatDate(invite.expires_at)}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={pending}
                            onClick={() => setConfirmInvite({ action: "resend", invite })}
                          >
                            Resend
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={pending}
                            onClick={() => setConfirmInvite({ action: "revoke", invite })}
                          >
                            Revoke
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </motion.div>

      <Sheet
        open={Boolean(active)}
        onOpenChange={(next) => {
          if (!next && !pending) setActiveId(null)
        }}
      >
        <SheetContent className="w-full overflow-hidden data-[side=right]:w-full data-[side=right]:sm:max-w-[560px]">
          {active ? (
            <>
              <SheetHeader>
                <SheetTitle className="truncate pr-8">{active.name}</SheetTitle>
                <SheetDescription>
                  {active.email} · Last seen {formatDate(active.last_seen_at)}
                </SheetDescription>
              </SheetHeader>

              <div className="min-h-0 flex-1 overflow-y-auto px-4">
                {error ? (
                  <p
                    role="alert"
                    className="mb-4 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-pretty text-destructive"
                  >
                    {error}
                  </p>
                ) : null}

                <p className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <Chip
                    className={
                      active.mfa_enrolled_at
                        ? "border-success/20 bg-success/10 text-success"
                        : "border-warning/20 bg-warning/10 text-warning"
                    }
                  >
                    {active.mfa_enrolled_at
                      ? `MFA enrolled ${formatDate(active.mfa_enrolled_at)}`
                      : "MFA not enrolled"}
                  </Chip>
                  <span>Added {formatDate(active.created_at)}</span>
                </p>

                <FieldGroupForm
                  groups={USER_FIELDS}
                  values={values}
                  idPrefix={`staff-${active.id}`}
                  onChange={(next) => setDrafts((current) => ({ ...current, [active.id]: next }))}
                />

                <div className="mt-6 rounded-[20px] bg-card p-5 shadow-card">
                  <p className="text-[15px] font-medium">Security</p>
                  <p className="mt-1 text-sm text-pretty text-muted-foreground">
                    Both actions are written to the audit log. A password reset sends the staff
                    member a recovery link; an MFA reset removes their authenticator so they enrol
                    again.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={pending}
                      onClick={() => setConfirmSecurity("password")}
                    >
                      <KeyRound aria-hidden="true" className="size-4" />
                      Send password reset
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={pending || !active.mfa_enrolled_at}
                      title={active.mfa_enrolled_at ? undefined : "No authenticator enrolled"}
                      onClick={() => setConfirmSecurity("mfa")}
                    >
                      <ShieldOff aria-hidden="true" className="size-4" />
                      Reset MFA
                    </Button>
                  </div>
                </div>
              </div>

              <SheetFooter>
                <div className="flex items-center justify-end gap-2">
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
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <Dialog open={inviteOpen} onOpenChange={(next) => !pending && setInviteOpen(next)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Invite a colleague</DialogTitle>
            <DialogDescription>
              They receive a link to set a password. The invitation expires after seven days.
            </DialogDescription>
          </DialogHeader>
          <FieldGroupForm
            groups={INVITE_FIELDS}
            values={inviteDraft}
            idPrefix="invite"
            onChange={setInviteDraft}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => setInviteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={pending || !canInvite}
              onClick={() => void sendInvite()}
            >
              <UserPlus aria-hidden="true" className="size-4" />
              {pending ? "Sending…" : "Send invite"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmSecurity !== null}
        onOpenChange={(next) => {
          if (!next) setConfirmSecurity(null)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {confirmSecurity === "password"
                ? "Send a password reset?"
                : "Reset the authenticator?"}
            </DialogTitle>
            <DialogDescription>
              {confirmSecurity === "password"
                ? `A recovery link goes to ${active?.email ?? "this staff member"}. They choose the new password themselves.`
                : `${active?.name ?? "This staff member"} loses their current authenticator and enrols a new one at next sign-in.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => setConfirmSecurity(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={confirmSecurity === "password" ? "default" : "destructive"}
              disabled={pending}
              onClick={runSecurity}
            >
              {pending ? "Working…" : confirmSecurity === "password" ? "Send reset" : "Reset MFA"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmInvite !== null}
        onOpenChange={(next) => {
          if (!next) setConfirmInvite(null)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {confirmInvite?.action === "resend"
                ? "Resend the invitation?"
                : "Revoke the invitation?"}
            </DialogTitle>
            <DialogDescription>
              {confirmInvite?.action === "resend"
                ? `A fresh link goes to ${confirmInvite?.invite.email}. An expired invitation is replaced.`
                : `${confirmInvite?.invite.email ?? "This person"} can no longer use the link.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => setConfirmInvite(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={confirmInvite?.action === "revoke" ? "destructive" : "default"}
              disabled={pending}
              onClick={runInvite}
            >
              {pending ? "Working…" : confirmInvite?.action === "resend" ? "Resend" : "Revoke"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
