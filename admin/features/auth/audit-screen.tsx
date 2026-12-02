"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ChevronDown, Search } from "lucide-react"
import { useState } from "react"
import { PageHeader } from "@/components/shared/page-header"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { AuditEntry } from "@/lib/api/types"
import { cn } from "@/lib/utils"

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/London",
})

export function AuditScreen({ entries }: { entries: AuditEntry[] }) {
  const [query, setQuery] = useState("")
  const [entityType, setEntityType] = useState("all")
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const reduceMotion = useReducedMotion()
  const shouldReduceMotion = reduceMotion ?? false

  const entityTypes = Array.from(new Set(entries.map((entry) => entry.entity_type))).sort()
  const entityOptions = [
    { value: "all", label: "All entities" },
    ...entityTypes.map((type) => ({ value: type, label: type.replaceAll("_", " ") })),
  ]

  const search = query.trim().toLowerCase()
  const visible = entries.filter((entry) => {
    const haystack = `${entry.action} ${entry.summary} ${entry.actor?.name ?? ""}`.toLowerCase()
    return (
      (search.length === 0 || haystack.includes(search)) &&
      (entityType === "all" || entry.entity_type === entityType)
    )
  })

  return (
    <div className="mx-auto flex h-full min-h-0 w-full flex-col">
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
          items={entityOptions}
          value={entityType}
          onValueChange={(next) => {
            if (next) setEntityType(next)
          }}
        >
          <SelectTrigger aria-label="Filter by entity" className="w-52">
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
      </div>

      <div className="mt-5 overflow-hidden rounded-4xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[190px]">When</TableHead>
              <TableHead className="w-[150px]">Actor</TableHead>
              <TableHead className="w-[190px]">Action</TableHead>
              <TableHead className="w-[160px]">Entity</TableHead>
              <TableHead>Summary</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <AnimatePresence initial={false} mode="popLayout">
              {visible.map((entry) => {
                const expanded = expandedId === entry.id
                const rowMotion = {
                  layout: !shouldReduceMotion,
                  initial: { opacity: 0, y: shouldReduceMotion ? 0 : -6 },
                  animate: { opacity: 1, y: 0 },
                  exit: { opacity: 0, y: shouldReduceMotion ? 0 : -4 },
                  transition: {
                    duration: shouldReduceMotion ? 0.12 : 0.2,
                    ease: shouldReduceMotion ? "easeOut" : ([0.16, 1, 0.3, 1] as const),
                  },
                } as const

                return [
                  <motion.tr
                    key={entry.id}
                    {...rowMotion}
                    className="border-b border-border/70 transition-colors hover:bg-muted/40"
                  >
                    <TableCell className="text-muted-foreground tabular-nums">
                      {dateFormat.format(new Date(entry.created_at))}
                    </TableCell>
                    <TableCell>{entry.actor?.name ?? "System"}</TableCell>
                    <TableCell className="font-medium">{entry.action}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {entry.entity_type.replaceAll("_", " ")}
                    </TableCell>
                    <TableCell className="max-w-[420px] text-pretty">{entry.summary}</TableCell>
                    <TableCell>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-label={expanded ? "Hide details" : "Show details"}
                        onClick={() => setExpandedId(expanded ? null : entry.id)}
                        className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40"
                      >
                        <ChevronDown
                          aria-hidden="true"
                          className={cn("size-4 transition-transform", expanded && "rotate-180")}
                        />
                      </button>
                    </TableCell>
                  </motion.tr>,
                  ...(expanded
                    ? [
                        <motion.tr
                          key={`${entry.id}-details`}
                          {...rowMotion}
                          className="border-b border-border/70 bg-muted/30"
                        >
                          <TableCell colSpan={6}>
                            <div className="grid gap-3 text-sm">
                              <p>
                                <span className="text-muted-foreground">Entity id: </span>
                                <span className="font-mono">{entry.entity_id ?? "—"}</span>
                              </p>
                              <div>
                                <p className="mb-1 text-muted-foreground">Changes</p>
                                <pre className="overflow-x-auto rounded-2xl bg-background p-3 font-mono text-sm ring-1 ring-border">
                                  {JSON.stringify(entry.changes, null, 2)}
                                </pre>
                              </div>
                            </div>
                          </TableCell>
                        </motion.tr>,
                      ]
                    : []),
                ]
              })}
            </AnimatePresence>
          </TableBody>
        </Table>

        {visible.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-muted-foreground">
            No audit entries match that search.
          </p>
        ) : null}
      </div>
    </div>
  )
}
