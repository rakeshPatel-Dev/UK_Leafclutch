import {
  LoadingFilterPills,
  LoadingHeader,
  LoadingMediaCards,
  LoadingPage,
} from "@/components/shared/page-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

export default function MediaLoading() {
  return (
    <LoadingPage label="Loading media…">
      <LoadingHeader
        title="Media library"
        description="Every image and document the site can use, and who uploaded it."
      />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <Skeleton className="h-11 w-full max-w-xs rounded-full" />
          <LoadingFilterPills labels={["All", "Public", "Private"]} />
        </div>
      </div>
      <LoadingMediaCards />
    </LoadingPage>
  )
}
