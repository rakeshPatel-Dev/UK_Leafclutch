"use client"

import { motion, useReducedMotion } from "framer-motion"

/** Shared sliding highlight used by page tabs and editor subtabs. */
export function TabIndicator({ layoutId }: { layoutId: string }) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.span
      aria-hidden="true"
      layoutId={layoutId}
      className="absolute inset-0 rounded-full bg-card shadow-sm ring-1 ring-border/60"
      transition={
        reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 240, damping: 30, mass: 0.9 }
      }
    />
  )
}
