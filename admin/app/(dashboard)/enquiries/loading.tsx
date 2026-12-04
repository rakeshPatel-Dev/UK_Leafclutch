import {
  LoadingFilterPills,
  LoadingHeader,
  LoadingPage,
  LoadingTable,
} from "@/components/shared/page-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

export default function EnquiriesLoading() {
  return (
    <LoadingPage label="Loading enquiries…">
      <LoadingHeader
        title="Enquiries"
        description="Messages from the public site. Read, reply and record the first response."
        action={false}
      />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <Skeleton className="h-11 w-full max-w-xs rounded-full" />
          <LoadingFilterPills labels={["All", "New", "In progress", "Closed"]} />
        </div>
        <Skeleton className="h-4 w-24" />
      </div>
      <LoadingTable columns={7} rows={6} />
    </LoadingPage>
  )
}
