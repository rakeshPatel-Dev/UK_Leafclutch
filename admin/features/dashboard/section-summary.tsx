import { FolderKanban } from "lucide-react"
import Link from "next/link"

import { BentoTile } from "@/features/dashboard/bento-tile"
import type { SectionCount } from "@/lib/api/dashboard"
import type { Tone } from "@/lib/tone"
import { toneSoft } from "@/lib/tone"
import { cn } from "@/lib/utils"

/** One tone per section keeps the group colours stable wherever they appear. */
const SECTION_TONES: Record<string, Tone> = {
  sections: "info",
  services: "violet",
  projects: "success",
  proof: "warning",
  faqs: "neutral",
  legal: "neutral",
}

const DOTS: Record<Tone, string> = {
  neutral: "bg-muted-foreground/40",
  info: "bg-info",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
  violet: "bg-violet",
}

/** Every content section at a glance, with the records still waiting on a decision. */
export function SectionSummary({ sections }: { sections: SectionCount[] }) {
  return (
    <BentoTile
      label="Content by section"
      icon={FolderKanban}
      tone="neutral"
      title="By section"
      description="Everything you publish, grouped."
      className="md:col-span-6 lg:col-span-5"
      bodyClassName="p-2"
    >
      <ul className="divide-y divide-border/50">
        {sections.map((section) => {
          const tone = SECTION_TONES[section.id] ?? "neutral"

          return (
            <li key={section.id}>
              <Link
                href={section.href}
                className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors duration-200 outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={cn("size-2 shrink-0 rounded-full", DOTS[tone])}
                  />
                  <span className="truncate text-[15px] font-medium">{section.label}</span>
                </span>
                <span className="flex items-center gap-2">
                  {section.toReview > 0 ? (
                    <span className="rounded-full bg-warning/10 px-2.5 py-0.5 text-sm font-medium whitespace-nowrap text-warning tabular-nums ring-1 ring-warning/20 ring-inset">
                      {section.toReview} to review
                    </span>
                  ) : null}
                  <span
                    className={cn(
                      "w-9 rounded-full border py-0.5 text-center text-sm font-medium tabular-nums",
                      toneSoft[tone],
                    )}
                  >
                    {section.total}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </BentoTile>
  )
}
