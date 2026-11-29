import { Badge } from "@/components/ui/badge"
import type { ReactNode } from "react"

export function PageHeader({
  title,
  description,
  badge,
  meta,
  actions,
}: {
  title: string
  description?: string
  badge?: string
  meta?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[32px] leading-[1.12] font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
            {title}
          </h1>
          {badge ? (
            <Badge variant="outline" className="border-dashed text-muted-foreground">
              {badge}
            </Badge>
          ) : null}
        </div>
        {description ? (
          <p className="mt-2 max-w-[62ch] text-base text-pretty text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      <div className="flex gap-4">
        {actions}
        {meta ? <p className="text-sm text-muted-foreground tabular-nums">{meta}</p> : null}
      </div>
    </div>
  )
}
