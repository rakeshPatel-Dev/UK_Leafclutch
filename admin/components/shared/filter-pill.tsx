"use client"

import { motion } from "framer-motion"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** A filter pill with a shared sliding highlight. */
export function FilterPill({
  active,
  layoutId,
  reduceMotion,
  onClick,
  children,
}: {
  active: boolean
  layoutId: string
  reduceMotion: boolean | null
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "relative rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
        active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {active ? (
        <motion.span
          aria-hidden="true"
          layoutId={layoutId}
          className="absolute inset-0 rounded-full bg-card shadow-sm ring-1 ring-border/60"
          transition={
            reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 240, damping: 30 }
          }
        />
      ) : null}
      <span className="relative z-10">{children}</span>
    </button>
  )
}
