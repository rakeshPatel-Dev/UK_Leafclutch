import { LoadingFilterTabs, LoadingHeader } from "@/components/shared/page-skeleton"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

const listRows = [0, 1, 2, 3, 4]

export default function DashboardLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex w-full max-w-[1180px] flex-col gap-8"
    >
      <span className="sr-only">Loading dashboard…</span>

      <LoadingHeader
        title="Dashboard"
        description="What needs a decision today, across the site."
        action={false}
        meta={false}
      />

      <section aria-label="Quick actions" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="flex flex-col gap-2 rounded-2xl bg-card p-4 shadow-card sm:flex-row sm:items-center sm:gap-3"
          >
            <Skeleton className="size-10 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-28 max-w-full" />
              <Skeleton className="mt-2 h-3 w-20 max-w-full" />
            </div>
          </div>
        ))}
      </section>

      <section aria-label="Content summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => {
          const hero = index === 0

          return (
            <div
              key={index}
              className={cn(
                "flex min-h-[154px] flex-col rounded-2xl p-4 shadow-card",
                hero
                  ? "bg-[linear-gradient(135deg,var(--brand-navy),var(--brand-navy-deep))]"
                  : "bg-card",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <Skeleton className={cn("h-4 w-24", hero && "bg-white/20")} />
                <Skeleton className={cn("size-8 shrink-0 rounded-md", hero && "bg-white/15")} />
              </div>
              <div className="mt-auto pt-4">
                <Skeleton className={cn("h-9 w-16", hero && "bg-white/20")} />
              </div>
              <Skeleton className={cn("mt-2 h-4 w-32 max-w-full", hero && "bg-white/15")} />
            </div>
          )
        })}
      </section>

      <section
        aria-labelledby="review-heading"
        className="overflow-hidden rounded-2xl bg-card shadow-card"
      >
        <div className="flex flex-col gap-5 border-b px-6 py-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2
              id="review-heading"
              className="text-lg font-semibold tracking-[-0.01em] text-primary"
            >
              Awaiting review
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Drafts and submitted items with no decision yet.
            </p>
          </div>
          <LoadingFilterTabs labels={["All", "Drafts", "In review"]} />
        </div>
        <div className="divide-y">
          {listRows.map((row) => (
            <div key={row} className="flex items-center gap-4 px-6 py-5">
              <Skeleton className="h-5 w-2/5 max-w-64" />
              <Skeleton className="ml-auto hidden h-5 w-24 sm:block" />
              <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-10 md:grid-cols-2 lg:gap-12">
        <section aria-labelledby="approvals-heading">
          <div className="flex items-start justify-between gap-4">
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
            <Skeleton className="h-7 w-10 rounded-full" />
          </div>
          <div className="mt-5 divide-y divide-border/70 border-t">
            {listRows.slice(0, 3).map((row) => (
              <div key={row} className="flex items-start justify-between gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <Skeleton className="h-4 w-40 max-w-full" />
                  <Skeleton className="mt-2 h-4 w-32 max-w-full" />
                </div>
                <Skeleton className="h-6 w-16 shrink-0 rounded-full" />
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="activity-heading">
          <div>
            <h2
              id="activity-heading"
              className="text-lg font-semibold tracking-[-0.01em] text-primary"
            >
              Recently changed
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Latest edits across all sections.</p>
          </div>
          <div className="mt-5 divide-y divide-border/70 border-t">
            {listRows.slice(0, 3).map((row) => (
              <div key={row} className="flex items-baseline justify-between gap-4 py-4">
                <Skeleton className="h-4 w-2/3 max-w-full" />
                <Skeleton className="h-4 w-16 shrink-0" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
