import { ReviewTable } from "@/features/dashboard/review-table"
import { PageHeader } from "@/components/shared/page-header"
import { approvalsExpiring, awaitingReview, recentActivity, stats } from "@/lib/mock/dashboard"

export default function DashboardPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-8">
      <PageHeader
        title="Dashboard"
        description="What needs a decision today, across the site."
        badge="Sample data"
      />

      <section aria-label="Content summary" className="overflow-hidden rounded-4xl border bg-card">
        <div className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-card px-6 py-6">
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className="mt-3 text-4xl font-semibold tracking-[-0.03em] tabular-nums">
                {stat.value}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{stat.note}</p>
            </div>
          ))}
        </div>
      </section>

      <ReviewTable items={awaitingReview} />

      <div className="grid gap-10 md:grid-cols-2 lg:gap-12">
        <section aria-labelledby="approvals-heading">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="approvals-heading" className="text-lg font-semibold tracking-[-0.01em]">
                Approvals expiring
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Proof hides when an approval lapses.
              </p>
            </div>
            <span className="rounded-full bg-muted px-3 py-1 text-sm font-medium text-muted-foreground tabular-nums">
              {approvalsExpiring.length}
            </span>
          </div>

          <ul className="mt-5 divide-y divide-border/70 border-t">
            {approvalsExpiring.map((approval) => (
              <li key={approval.id} className="flex items-start justify-between gap-4 py-4">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-medium">{approval.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {approval.kind} · expires {approval.expires}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-warning/10 px-3 py-1 text-sm font-medium whitespace-nowrap text-warning tabular-nums">
                  {approval.daysLeft} days
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="activity-heading">
          <div>
            <h2 id="activity-heading" className="text-lg font-semibold tracking-[-0.01em]">
              Recently changed
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Latest edits across all sections.</p>
          </div>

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
        </section>
      </div>
    </div>
  )
}
