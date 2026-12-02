"use client"

import { Search, UserPlus } from "lucide-react"
import { useState } from "react"
import { AnimatedList } from "@/components/shared/animated-list"
import { PageHeader } from "@/components/shared/page-header"
import { ViewTabs } from "@/components/shared/view-tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { INVITE_FIELDS, USER_FIELDS } from "@/config/user-fields"
import { FieldGroupForm } from "@/features/content/field-group-form"
import { inviteUser, saveUser } from "@/lib/actions/users"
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
  const [activeId, setActiveId] = useState(initialUsers[0]?.id ?? "")
  const [invites, setInvites] = useState<AdminInvite[]>(initialInvites)
  const [inviteDraft, setInviteDraft] = useState<FormValues>({
    name: "",
    email: "",
    role: "Editor",
  })
  const [query, setQuery] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const active = staff.find((record) => record.id === activeId) ?? staff[0]
  const values = active ? drafts[active.id] : {}
  const dirty = Boolean(active) && !isSameValues(values, saved[active?.id ?? ""])
  const search = query.trim().toLowerCase()

  function select(id: string) {
    setActiveId(id)
    setQuery("")
  }

  async function save() {
    if (!active || pending) return

    setPending(true)
    setError(null)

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
  }

  const visibleStaff = staff.filter((record) => {
    const haystack = `${record.name} ${record.email}`.toLowerCase()
    return search.length === 0 || haystack.includes(search)
  })
  const visibleInvites = invites.filter((record) => {
    const haystack = `${record.name} ${record.email}`.toLowerCase()
    return search.length === 0 || haystack.includes(search)
  })

  return (
    <div className="mx-auto flex h-full min-h-0 w-full flex-col lg:overflow-hidden">
      <PageHeader
        title={view === "staff" ? (active?.name ?? "Staff") : "Invitations"}
        description={
          view === "staff"
            ? (active?.email ?? "Staff accounts and their access.")
            : "Pending invitations expire after seven days."
        }
        badge={view === "staff" ? active?.role : undefined}
        meta={
          view === "staff"
            ? active
              ? `Last seen ${formatDate(active.last_seen_at)}`
              : undefined
            : `${invites.length} pending`
        }
        actions={
          view === "staff" ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="ghost" disabled={!dirty || pending} onClick={discard}>
                Discard
              </Button>
              <Button type="button" disabled={!dirty || pending} onClick={save}>
                {pending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          ) : undefined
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
        <ViewTabs
          label="User views"
          views={VIEWS}
          value={view}
          onChange={(next) => {
            setView(next as View)
            setQuery("")
          }}
          panelIdPrefix="users-panel"
        />
        <p className="text-sm text-muted-foreground tabular-nums">
          {staff.length} staff · {invites.length} {invites.length === 1 ? "invite" : "invites"}
        </p>
      </div>

      <div
        role="tabpanel"
        id="users-panel-staff"
        aria-labelledby="view-tab-staff"
        hidden={view !== "staff"}
        className="mt-6 grid min-h-0 gap-6 lg:flex-1 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start lg:gap-8"
      >
        <div className="lg:sticky lg:top-24">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={query}
              aria-label="Search staff"
              placeholder="Search staff"
              className="pl-10"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          <AnimatedList
            items={visibleStaff}
            getKey={(record) => record.id}
            className="mt-4 flex flex-col gap-1 rounded-3xl bg-muted p-2"
          >
            {(record) => {
              const draft = drafts[record.id]
              const disabled = asBoolean(draft?.disabled)

              return (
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
                      className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        disabled ? "bg-muted-foreground/50" : "bg-success",
                      )}
                    />
                    <span className="truncate">
                      {asString(draft?.role, record.role)}
                      {disabled ? " · Disabled" : ""}
                      {record.mfa_enrolled_at ? " · MFA" : " · No MFA"}
                    </span>
                  </span>
                </button>
              )
            }}
          </AnimatedList>

          {visibleStaff.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-pretty text-muted-foreground">
              No staff match that search.
            </p>
          ) : null}
        </div>

        <div className="min-w-0">
          {active ? (
            <>
              <p className="mb-3 text-sm text-muted-foreground">
                MFA{" "}
                {active.mfa_enrolled_at
                  ? `enrolled ${formatDate(active.mfa_enrolled_at)}`
                  : "not enrolled"}{" "}
                · Last sign-in {formatDate(active.last_sign_in_at)}
              </p>
              <FieldGroupForm
                groups={USER_FIELDS}
                values={values}
                idPrefix={`staff-${active.id}`}
                onChange={(next) => setDrafts((current) => ({ ...current, [active.id]: next }))}
              />
            </>
          ) : null}
        </div>
      </div>

      <div
        role="tabpanel"
        id="users-panel-invites"
        aria-labelledby="view-tab-invites"
        hidden={view !== "invites"}
        className="mt-6 grid min-h-0 gap-6 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8"
      >
        <div className="min-w-0">
          <div className="relative max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={query}
              aria-label="Search invites"
              placeholder="Search invites"
              className="pl-10"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          <AnimatedList
            items={visibleInvites}
            getKey={(invite) => invite.id}
            className="mt-4 divide-y overflow-hidden rounded-3xl border bg-card"
            itemClassName="flex flex-wrap items-center gap-4 px-5 py-4"
          >
            {(invite) => (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{invite.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{invite.email}</p>
                </div>
                <p className="text-sm text-muted-foreground">{invite.role}</p>
                <p className="text-sm text-muted-foreground">
                  Expires {formatDate(invite.expires_at)}
                </p>
              </>
            )}
          </AnimatedList>

          {visibleInvites.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-pretty text-muted-foreground">
              No pending invites match that search.
            </p>
          ) : null}
        </div>

        <div className="lg:sticky lg:top-24">
          <FieldGroupForm
            groups={INVITE_FIELDS}
            values={inviteDraft}
            idPrefix="invite"
            onChange={setInviteDraft}
          />
          <div className="mt-3 flex justify-end">
            <Button
              type="button"
              disabled={
                pending ||
                asString(inviteDraft.name).trim().length === 0 ||
                asString(inviteDraft.email).trim().length === 0
              }
              onClick={sendInvite}
            >
              <UserPlus aria-hidden="true" className="size-4" />
              Send invite
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
