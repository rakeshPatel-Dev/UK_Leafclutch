"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowRight, List } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { AnimatedList } from "@/components/shared/animated-list"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ReviewItem } from "@/lib/api/dashboard"
import { cn } from "@/lib/utils"

type FilterId = "all" | "draft" | "in_review"

const filters: { id: FilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "draft", label: "Drafts" },
  { id: "in_review", label: "In review" },
]

function matches(item: ReviewItem, filter: FilterId) {
  return filter === "all" || item.status === filter
}

export function ReviewTable({ items }: { items: ReviewItem[] }) {
  const [filter, setFilter] = useState<FilterId>("all")
  const reduceMotion = useReducedMotion()
  const shouldReduceMotion = reduceMotion ?? false
  const visible = items.filter((item) => matches(item, filter))

  return (
    <section
      aria-labelledby="review-heading"
      className="overflow-hidden rounded-2xl bg-card shadow-card"
    >
      <div className="flex flex-col gap-5 border-b px-6 py-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="review-heading" className="text-lg font-semibold tracking-[-0.01em] text-primary">
            Awaiting review
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Drafts and submitted items with no decision yet.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter review items"
          className="inline-flex w-full justify-between rounded-full bg-muted p-1 sm:w-fit sm:justify-start"
        >
          {filters.map((entry) => {
            const selected = filter === entry.id
            const count = items.filter((item) => matches(item, entry.id)).length

            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setFilter(entry.id)}
                className={cn(
                  "relative flex flex-1 items-center justify-center rounded-full px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors sm:flex-none sm:px-4",
                  selected
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {selected ? (
                  <motion.span
                    aria-hidden="true"
                    layoutId="review-filter-pill"
                    className="primary-depth absolute inset-0 rounded-full shadow-button"
                    transition={
                      reduceMotion ? { duration: 0 } : { type: "spring", bounce: 0, duration: 0.45 }
                    }
                  />
                ) : null}
                <span className="relative z-10">
                  {entry.label}
                  <span
                    className={cn(
                      "ml-2 text-sm tabular-nums",
                      selected ? "text-primary-foreground/75" : "text-muted-foreground/80",
                    )}
                  >
                    {count}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {visible.length} {visible.length === 1 ? "item" : "items"} shown.
      </p>

      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-6">Item</TableHead>
              <TableHead className="hidden lg:table-cell">Section</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden xl:table-cell">Owner</TableHead>
              <TableHead className="pr-6 text-right">Updated</TableHead>
              <TableHead className="pr-6 text-right">
                <span className="sr-only">Action</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <AnimatePresence initial={false} mode="popLayout">
              {visible.map((item) => (
                <motion.tr
                  key={item.id}
                  layout={!shouldReduceMotion}
                  initial={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -4 }}
                  transition={{
                    duration: shouldReduceMotion ? 0.12 : 0.2,
                    ease: shouldReduceMotion ? "easeOut" : [0.16, 1, 0.3, 1],
                  }}
                  className="border-b border-border/70 transition-colors hover:bg-muted/40"
                >
                  <TableCell className="pl-6 font-medium">
                    <Link
                      href={item.href}
                      className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      {item.title}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">
                    {item.section}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={item.status} />
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground xl:table-cell">
                    {item.owner}
                  </TableCell>
                  <TableCell className="pr-6 text-right whitespace-nowrap text-muted-foreground tabular-nums">
                    {item.updated}
                  </TableCell>
                  <TableCell className="pr-6 text-right">
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      Open
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </TableCell>
                </motion.tr>
              ))}
            </AnimatePresence>
            {visible.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                  <p>Nothing in this view.</p>
                  {items.length > 0 ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={() => setFilter("all")}
                    >
                      <List aria-hidden="true" className="size-4" />
                      Show all items
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>

      <AnimatedList
        items={visible}
        getKey={(item) => item.id}
        className="md:hidden"
        itemClassName="border-b border-border/70 px-6 py-5 last:border-b-0"
      >
        {(item) => (
          <div>
            <div className="flex items-start justify-between gap-4">
              <Link
                href={item.href}
                className="rounded-sm text-[15px] font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                {item.title}
              </Link>
              <StatusBadge status={item.status} className="shrink-0" />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {item.section} · {item.owner} · {item.updated}
            </p>
            <Link
              href={item.href}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              Open item
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        )}
      </AnimatedList>
      <div className="md:hidden">
        {visible.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">
            <p>Nothing in this view.</p>
            {items.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => setFilter("all")}
              >
                <List aria-hidden="true" className="size-4" />
                Show all items
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}
