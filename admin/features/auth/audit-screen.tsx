"use client"

import { ChevronRight, Search } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import type { AuditEntry } from "@/lib/api/types"
import { toneSoft, type Tone } from "@/lib/tone"
import { cn } from "@/lib/utils"

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/London",
})

const DATE_FILTERS = [
  { value: "all", label: "All time" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
] as const

/** Colour by action family, so a scan separates content from access changes. */
function actionTone(action: string): Tone {
  if (action.startsWith("auth.")) return "neutral"
  if (action.startsWith("user.") || action.includes("user")) return "danger"
  if (action.startsWith("approval.")) return "warning"
  return "info"
}

function entityHref(entityType: string, entityId: string | null): string | null {
  if (!entityId) return null

  const type = entityType.replaceAll("_", "-")

  if (type.startsWith("project")) return `/projects/${entityId}`
  if (type.startsWith("proof")) return "/proof"
  if (type.startsWith("faq")) return "/faqs"
  if (type.startsWith("service")) return "/services"
  if (type.startsWith("legal")) return "/legal"
  if (type.startsWith("media")) return "/media"
  if (type.startsWith("user")) return "/users"
  if (type.startsWith("enquir")) return "/enquiries"
  if (type.startsWith("page-section")) return "/sections"

  return null
}

export function AuditScreen({ entries }: { entries: AuditEntry[] }) {
  const [query, setQuery] = useState("")
  const [entityType, setEntityType] = useState("all")
  const [actor, setActor] = useState("all")
  const [action, setAction] = useState("all")
  const [period, setPeriod] = useState<string>("all")
  const [selected, setSelected] = useState<AuditEntry | null>(null)

  const entityTypes = Array.from(new Set(entries.map((entry) => entry.entity_type))).sort()
  const entityOptions = [
    { value: "all", label: "All entities" },
    ...entityTypes.map((type) => ({ value: type, label: type.replaceAll("_", " ") })),
  ]

  const actors = Array.from(
    new Set(
      entries.map((entry) => entry.actor?.name).filter((name): name is string => Boolean(name)),
    ),
  ).sort()
  const actorOptions = [
    { value: "all", label: "All actors" },
    ...actors.map((name) => ({ value: name, label: name })),
  ]

  const actions = Array.from(new Set(entries.map((entry) => entry.action))).sort()
  const actionOptions = [
    { value: "all", label: "All actions" },
    ...actions.map((name) => ({ value: name, label: name })),
  ]

  const search = query.trim().toLowerCase()
  // Relative to the newest entry, not the clock, so render stays deterministic.
  const latest = entries.reduce((max, entry) => Math.max(max, Date.parse(entry.created_at)), 0)
  const cutoff = period === "all" ? null : latest - Number(period) * 86_400_000
  const visible = entries.filter((entry) => {
    const haystack = `${entry.action} ${entry.summary} ${entry.actor?.name ?? ""}`.toLowerCase()
    const recent = cutoff === null || Date.parse(entry.created_at) >= cutoff

    return (
      (search.length === 0 || haystack.includes(search)) &&
      (entityType === "all" || entry.entity_type === entityType) &&
      (actor === "all" || (entry.actor?.name ?? "System") === actor) &&
      (action === "all" || entry.action === action) &&
      recent
    )
  })

  const selectedHref = selected ? entityHref(selected.entity_type, selected.entity_id) : null

  return (
    <div className="mx-auto flex w-full flex-col">
      <PageHeader
        title="Audit log"
        description="Twelve months of administrative actions. Metadata only: never message contents, note bodies or raw email addresses."
        meta={`${entries.length} entries`}
      />

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative max-w-sm min-w-0 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={query}
            aria-label="Search the audit log"
            placeholder="Search action, summary or actor"
            className="pl-10"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <Select
          items={actorOptions}
          value={actor}
          onValueChange={(next) => {
            if (next) setActor(next)
          }}
        >
          <SelectTrigger aria-label="Filter by actor" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {actorOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          items={actionOptions}
          value={action}
          onValueChange={(next) => {
            if (next) setAction(next)
          }}
        >
          <SelectTrigger aria-label="Filter by action" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {actionOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          items={entityOptions}
          value={entityType}
          onValueChange={(next) => {
            if (next) setEntityType(next)
          }}
        >
          <SelectTrigger aria-label="Filter by entity" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {entityOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          items={DATE_FILTERS.map((option) => ({ value: option.value, label: option.label }))}
          value={period}
          onValueChange={(next) => {
            if (next) setPeriod(next)
          }}
        >
          <SelectTrigger aria-label="Filter by date" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DATE_FILTERS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Search}
          tone="neutral"
          title="No audit entries match"
          description="Try another actor, action, entity or date range."
          className="mt-6"
        />
      ) : (
        <div className="mt-5 overflow-hidden rounded-[20px] bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[190px]">When</TableHead>
                <TableHead className="w-[150px]">Actor</TableHead>
                <TableHead className="w-[210px]">Action</TableHead>
                <TableHead className="w-[160px]">Entity</TableHead>
                <TableHead>Summary</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((entry) => (
                <TableRow
                  key={entry.id}
                  className="cursor-pointer"
                  onClick={() => setSelected(entry)}
                >
                  <TableCell className="text-muted-foreground tabular-nums">
                    {dateFormat.format(new Date(entry.created_at))}
                  </TableCell>
                  <TableCell>{entry.actor?.name ?? "System"}</TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "inline-flex max-w-[200px] items-center gap-1.5 truncate rounded-full border px-2.5 py-0.5 text-sm",
                        toneSoft[actionTone(entry.action)],
                      )}
                    >
                      {entry.action}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {entry.entity_type.replaceAll("_", " ")}
                  </TableCell>
                  <TableCell className="max-w-[420px] text-pretty">{entry.summary}</TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Open entry"
                      onClick={(event) => {
                        event.stopPropagation()
                        setSelected(entry)
                      }}
                    >
                      <ChevronRight aria-hidden="true" className="size-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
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
        <SheetContent className="w-full data-[side=right]:w-full data-[side=right]:sm:max-w-[560px]">
          {selected ? (
            <>
              <SheetHeader>
                <SheetTitle className="truncate pr-8">{selected.summary}</SheetTitle>
                <SheetDescription>
                  {dateFormat.format(new Date(selected.created_at))} ·{" "}
                  {selected.actor?.name ?? "System"}
                </SheetDescription>
              </SheetHeader>
              <div className="min-h-0 flex-1 overflow-y-auto px-4">
                <dl className="grid gap-4 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Action</dt>
                    <dd className="mt-1">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm",
                          toneSoft[actionTone(selected.action)],
                        )}
                      >
                        {selected.action}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Entity</dt>
                    <dd className="mt-1 font-medium">
                      {selected.entity_type.replaceAll("_", " ")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Entity id</dt>
                    <dd className="mt-1 font-mono text-sm">{selected.entity_id ?? "—"}</dd>
                  </div>
                </dl>

                <div className="mt-6">
                  <p className="mb-2 text-sm text-muted-foreground">Changes</p>
                  <pre className="overflow-x-auto rounded-2xl bg-muted/40 p-4 font-mono text-sm ring-1 ring-border">
                    {JSON.stringify(selected.changes, null, 2)}
                  </pre>
                </div>

                {selectedHref ? (
                  <Link
                    href={selectedHref}
                    className={cn(buttonVariants({ variant: "outline" }), "mt-6")}
                  >
                    Open entity
                  </Link>
                ) : null}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  )
}
