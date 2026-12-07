import type { ReactNode } from "react"

import type { Tone } from "@/lib/tone"
import { toneDeep, toneRichGlow } from "@/lib/tone"
import { cn } from "@/lib/utils"

/**
 * A figure inside a tile. Deep tone surface with a grain layer, so the numbers
 * carry the colour and the tile header stays quiet.
 */
export function StatCell({
  label,
  value,
  note,
  tone,
  dot,
  className,
}: {
  label: string
  value: ReactNode
  note?: ReactNode
  tone: Tone
  /** Optional status dot, for a cell that names a content state. */
  dot?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "surface-noise relative isolate flex flex-col justify-center overflow-hidden rounded-2xl px-4 py-3 ring-1 ring-white/10 ring-inset",
        toneDeep[tone],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-0", toneRichGlow[tone])}
      />
      <p className="relative z-10 flex items-center gap-2 text-sm text-white/60">
        {dot ? (
          <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", dot)} />
        ) : null}
        {label}
      </p>
      <p className="relative z-10 mt-1 text-2xl font-semibold text-white tabular-nums">{value}</p>
      {note ? <p className="relative z-10 mt-0.5 text-sm text-white/50">{note}</p> : null}
    </div>
  )
}
