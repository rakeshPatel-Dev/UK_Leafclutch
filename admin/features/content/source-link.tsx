import { ArrowUpRight } from "lucide-react"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * A link to the screen that owns a related record, styled as a quiet button.
 * It opens in a new tab so the current section keeps its unsaved draft.
 */
export function SourceLink({
  href,
  children,
  className,
}: {
  href: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noreferrer"
      className={cn(buttonVariants({ variant: "ghost", size: "sm" }), className)}
    >
      {children}
      <ArrowUpRight aria-hidden="true" className="size-4" />
    </Link>
  )
}
