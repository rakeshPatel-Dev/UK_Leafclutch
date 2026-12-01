"use client"

import { motion, useReducedMotion } from "framer-motion"

/** Shared sliding highlight used by page tabs and editor subtabs. */
export function TabIndicator({ layoutId }: { layoutId: string }) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.span
      aria-hidden="true"
      layoutId={layoutId}
      className="absolute inset-0 rounded-full bg-primary shadow-sm"
      transition={
        reduceMotion ? { duration: 0 } : { type: "tween", duration: 0.18, ease: [0.22, 1, 0.36, 1] }
      }
    />
  )
}
