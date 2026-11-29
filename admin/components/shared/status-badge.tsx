import { Badge } from "@/components/ui/badge"
import type { ContentStatus } from "@/lib/types/content"
import { cn } from "@/lib/utils"

const styles: Record<ContentStatus, { label: string; dot: string; className: string }> = {
  draft: {
    label: "Draft",
    dot: "bg-muted-foreground",
    className: "border-border bg-muted/50 text-muted-foreground",
  },
  in_review: {
    label: "In review",
    dot: "bg-warning",
    className: "border-warning/20 bg-warning/10 text-warning",
  },
  published: {
    label: "Published",
    dot: "bg-success",
    className: "border-success/20 bg-success/10 text-success",
  },
  unpublished: {
    label: "Unpublished",
    dot: "bg-muted-foreground/60",
    className: "border-border bg-transparent text-muted-foreground",
  },
  archived: {
    label: "Archived",
    dot: "bg-muted-foreground/40",
    className: "border-border bg-transparent text-muted-foreground",
  },
}

export function StatusBadge({ status, className }: { status: ContentStatus; className?: string }) {
  const style = styles[status]

  return (
    <Badge variant="outline" className={cn("gap-2", style.className, className)}>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", style.dot)} />
      {style.label}
    </Badge>
  )
}
