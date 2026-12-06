"use client"

import { AnimatePresence, motion } from "framer-motion"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type AnimatedListProps<T> = {
  items: readonly T[]
  getKey: (item: T) => string
  children: (item: T) => ReactNode
  className?: string
  itemClassName?: string | ((item: T) => string | undefined)
  /** False while a drag owns the positions, so layout springs do not fight it. */
  animateLayout?: boolean
}

/** Keeps searchable and filterable lists from popping between result sets. */
export function AnimatedList<T>({
  items,
  getKey,
  children,
  className,
  itemClassName,
  animateLayout = true,
}: AnimatedListProps<T>) {
  const reduceMotion = useReducedMotion()
  const shouldReduceMotion = reduceMotion ?? false
  const layoutAnimation = animateLayout && !shouldReduceMotion

  return (
    <motion.ul layout={layoutAnimation} className={className}>
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((item) => (
          <motion.li
            key={getKey(item)}
            layout={layoutAnimation}
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -4 }}
            transition={{
              duration: shouldReduceMotion ? 0.12 : 0.2,
              ease: shouldReduceMotion ? "easeOut" : [0.16, 1, 0.3, 1],
            }}
            className={cn(
              typeof itemClassName === "function" ? itemClassName(item) : itemClassName,
            )}
          >
            {children(item)}
          </motion.li>
        ))}
      </AnimatePresence>
    </motion.ul>
  )
}
