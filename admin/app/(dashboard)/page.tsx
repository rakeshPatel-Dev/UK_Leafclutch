import { ReviewTable } from "@/features/dashboard/review-table"
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  History,
  Images,
  Mail,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { CountUp } from "@/components/shared/count-up"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { requireSessionUser } from "@/lib/auth/server"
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
  const [user, { stats, awaitingReview, approvalsExpiring, recentActivity }] = await Promise.all([
    requireSessionUser(),
    loadDashboard(),
  ])

  const quickActions: {
    label: string
    note: string
    href: string
    icon: LucideIcon
    tone: Tone
  }[] = [
    {
      label: "Review queue",
      note: "Drafts to decide",
      href: "#review-heading",
      icon: ClipboardList,
      tone: "warning",
    },
    {
      label: "Triage enquiries",
      note: "Read and reply",
      href: "/enquiries",
      icon: Mail,
      tone: "info",
    },
    ...(user.role === "admin"
      ? [
          {
            label: "Client approvals",
            note: "Publish proof",
            href: "/approvals",
            icon: ShieldCheck,
            tone: "success" as Tone,
          },
        ]
      : []),
    {
      label: "Media library",
      note: "Images and files",
      href: "/media",
      icon: Images,
      tone: "neutral",
    },
  ]

  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-8">
      <PageHeader title="Dashboard" description="What needs a decision today, across the site." />

      <section
        aria-label="Quick actions"
        className="reveal-stagger grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {quickActions.map((action) => {
          const Icon = action.icon

          return (
            <Link
              key={action.href}
              href={action.href}
              className="group flex flex-col gap-2 rounded-2xl bg-card p-4 shadow-card transition-shadow duration-200 outline-none hover:shadow-raised focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:flex-row sm:items-center sm:gap-3"
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-lg",
                  toneChip[action.tone],
                )}
              >
                <Icon aria-hidden="true" className="size-4.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{action.label}</span>
                <span className="block truncate text-sm text-muted-foreground">{action.note}</span>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="hidden size-4 shrink-0 text-muted-foreground transition-colors duration-200 group-hover:text-foreground sm:block"
              />
            </Link>
          )
        })}
      </section>

      <section
        aria-label="Content summary"
        className="reveal-stagger grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {stats.map((stat, index) => {
          const style = STAT_STYLES[stat.id]
          const Icon = style.icon
          const hero = index === 0

          const href =
            stat.id === "review"
              ? "#review-heading"
              : stat.id === "enquiries"
                ? "/enquiries"
                : stat.id === "approvals"
                  ? "/approvals"
                  : "/audit"

          return (
            <Link
              key={stat.id}
              href={href}
              className={cn(
                "group relative flex min-h-[154px] flex-col overflow-hidden rounded-2xl p-4 shadow-card transition-shadow duration-200 outline-none hover:shadow-raised focus-visible:ring-[3px] focus-visible:ring-ring/40",
                hero
                  ? "bg-[linear-gradient(135deg,var(--brand-navy),var(--brand-navy-deep))] text-white"
                  : "bg-card",
              )}
            >
              {hero ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_80%_at_100%_100%,rgba(2,229,2,0.22),transparent_60%)]"
                />
              ) : null}
              <div className="relative flex items-start justify-between gap-3">
                <p className={cn("text-sm", hero ? "text-white/75" : "text-muted-foreground")}>
                  {stat.label}
                </p>
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-md",
                    hero ? "bg-white/15 text-white" : toneChip[style.tone],
                  )}
                >
                  <Icon aria-hidden="true" className="size-4" />
                </span>
              </div>
              <p
                className={cn(
                  "relative mt-auto pt-4 text-[38px] leading-none font-semibold tracking-[-0.04em] tabular-nums",
                  hero ? "text-white" : toneText[style.tone],
                )}
              >
                <CountUp value={stat.value} />
              </p>
              <p
                className={cn(
                  "relative mt-2 text-sm",
                  hero ? "text-white/70" : "text-muted-foreground",
                )}
              >
                {stat.note}
              </p>
            </Link>
          )
        })}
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
                <h2
                  id="approvals-heading"
                  className="text-lg font-semibold tracking-[-0.01em] text-primary"
                >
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
                    <Link
                      href={approval.href}
                      className="block truncate text-[15px] font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      {approval.recordTitle}
                    </Link>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {approval.recordKind} · expires {approval.expires}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-sm font-medium whitespace-nowrap tabular-nums",
                        approval.daysLeft <= 7
                          ? "bg-destructive/10 text-destructive"
                          : "bg-warning/10 text-warning",
                      )}
                    >
                      {approval.daysLeft} days
                    </span>
                    <Link
                      href={approval.href}
                      className="hidden items-center gap-1.5 text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 sm:inline-flex"
                    >
                      <ClipboardCheck aria-hidden="true" className="size-4" />
                      Review
                    </Link>
                  </div>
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
              <h2
                id="activity-heading"
                className="text-lg font-semibold tracking-[-0.01em] text-primary"
              >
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
