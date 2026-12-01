import { Skeleton } from "@/components/ui/skeleton"

export default function DashboardLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex w-full max-w-[1180px] flex-col gap-8"
    >
      <span className="sr-only">Loading page…</span>

      <div>
        <Skeleton className="h-10 w-52 max-w-full sm:h-11" />
        <Skeleton className="mt-3 h-5 w-80 max-w-full" />
      </div>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-4xl border bg-border lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="bg-card px-6 py-6">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-4 h-9 w-16" />
            <Skeleton className="mt-3 h-4 w-32 max-w-full" />
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-4xl border bg-card">
        <div className="flex items-center justify-between gap-4 border-b px-6 py-5">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-9 w-32 rounded-full" />
        </div>
        <div className="divide-y">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-4 px-6 py-5">
              <Skeleton className="h-5 w-2/5 max-w-64" />
              <Skeleton className="ml-auto hidden h-5 w-24 sm:block" />
              <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
