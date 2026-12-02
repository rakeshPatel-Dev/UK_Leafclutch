import { ReviewTable } from "@/features/dashboard/review-table"
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  History,
  Mail,
  type LucideIcon,
} from "lucide-react"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { loadDashboard, type DashboardStat } from "@/lib/api/dashboard"
import type { Tone } from "@/lib/tone"
import { toneChip, toneText } from "@/lib/tone"
import { cn } from "@/lib/utils"

const STAT_STYLES = {
  review: { icon: ClipboardList, tone: "warning" },
  enquiries: { icon: Mail, tone: "info" },
  approvals: { icon: CalendarClock, tone: "danger" },
  published: { icon: CheckCircle2, tone: "success" },
} satisfies Record<DashboardStat["id"], { icon: LucideIcon; tone: Tone }>

export const instant = false

export default async function DashboardPage() {
  const { stats, awaitingReview, approvalsExpiring, recentActivity } = await loadDashboard()

  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-8">
      <PageHeader title="Dashboard" description="What needs a decision today, across the site." />

      <section aria-label="Content summary" className="overflow-hidden rounded-4xl border bg-card">
        <div className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
          {stats.map((stat) => {
            const style = STAT_STYLES[stat.id]
            const Icon = style.icon

            return (
              <div key={stat.id} className="bg-card px-6 py-6">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-xl",
                      toneChip[style.tone],
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                </div>
                <p
                  className={cn(
                    "mt-3 text-4xl font-semibold tracking-[-0.03em] tabular-nums",
                    toneText[style.tone],
                  )}
                >
                  {stat.value}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">{stat.note}</p>
              </div>
            )
          })}
        </div>
      </section>

      <ReviewTable items={awaitingReview} />

      <div className="grid gap-10 md:grid-cols-2 lg:gap-12">
        <section aria-labelledby="approvals-heading">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-xl",
                  toneChip.warning,
                )}
              >
                <CalendarClock aria-hidden="true" className="size-4.5" />
              </span>
              <div>
                <h2 id="approvals-heading" className="text-lg font-semibold tracking-[-0.01em]">
                  Approvals expiring
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Proof hides when an approval lapses.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-warning/10 px-3 py-1 text-sm font-medium text-warning tabular-nums">
              {approvalsExpiring.length}
            </span>
          </div>

          {approvalsExpiring.length === 0 ? (
            <EmptyState
              compact
              icon={CalendarClock}
              tone="warning"
              title="Nothing expiring"
              description="Approvals you record will appear here before they lapse."
              className="mt-5"
            />
          ) : (
            <ul className="mt-5 divide-y divide-border/70 border-t">
              {approvalsExpiring.map((approval) => (
                <li key={approval.id} className="flex items-start justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium">{approval.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {approval.kind} · expires {approval.expires}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-3 py-1 text-sm font-medium whitespace-nowrap tabular-nums",
                      approval.daysLeft <= 7
                        ? "bg-destructive/10 text-destructive"
                        : "bg-warning/10 text-warning",
                    )}
                  >
                    {approval.daysLeft} days
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="activity-heading">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-xl",
                toneChip.info,
              )}
            >
              <History aria-hidden="true" className="size-4.5" />
            </span>
            <div>
              <h2 id="activity-heading" className="text-lg font-semibold tracking-[-0.01em]">
                Recently changed
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Latest edits across all sections.
              </p>
            </div>
          </div>

          {recentActivity.length === 0 ? (
            <EmptyState
              compact
              icon={History}
              tone="info"
              title="No changes yet"
              description="Edits across the site will show up here."
              className="mt-5"
            />
          ) : (
            <ul className="mt-5 divide-y divide-border/70 border-t">
              {recentActivity.map((entry) => (
                <li key={entry.id} className="flex items-baseline justify-between gap-4 py-4">
                  <p className="min-w-0 text-[15px]">
                    <span className="text-muted-foreground">{entry.actor}</span> {entry.summary}
                  </p>
                  <span className="shrink-0 text-sm whitespace-nowrap text-muted-foreground tabular-nums">
                    {entry.time}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
