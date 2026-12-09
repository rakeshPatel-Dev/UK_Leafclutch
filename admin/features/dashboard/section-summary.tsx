import { FolderKanban } from "lucide-react"
import Link from "next/link"

import { BentoTile } from "@/features/dashboard/bento-tile"
import { meterFill } from "@/features/dashboard/meter"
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

/**
 * Every content section at a glance: one thick bar per section, its length
 * relative to the largest section, coloured by the same tone the row view uses.
 * The share waiting on a decision is marked in amber on top of it.
 */
export function SectionSummary({ sections }: { sections: SectionCount[] }) {
  const longest = Math.max(1, ...sections.map((section) => section.total))

  return (
    <BentoTile
      label="Content by section"
      icon={FolderKanban}
      tone="neutral"
      title="By section"
      description="Everything on the site, grouped."
      className="md:col-span-6 lg:col-span-5"
      bodyClassName="p-2"
    >
      <ul className="divide-y divide-border/50">
        {sections.map((section) => {
          const tone = SECTION_TONES[section.id] ?? "neutral"
          const filled = section.total === 0 ? 0 : Math.max(6, (section.total / longest) * 100)
          const toReview = section.total === 0 ? 0 : (section.toReview / longest) * 100

          return (
            <li key={section.id}>
              <Link
                href={section.href}
                className="block rounded-xl px-3 py-3 transition-colors duration-200 outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={cn("size-2 shrink-0 rounded-full", DOTS[tone])}
                    />
                    <span className="truncate text-[15px] font-medium">{section.label}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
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
                </span>

                <span
                  aria-hidden="true"
                  data-slot="section-bar"
                  className="relative mt-2.5 block h-3.5 w-full overflow-hidden rounded-full bg-muted/70 ring-1 ring-border/40 ring-inset"
                >
                  <span
                    data-slot="section-bar-total"
                    className={cn("absolute inset-y-0 left-0 rounded-full", meterFill[tone])}
                    style={{ width: `${filled}%` }}
                  />
                  {toReview > 0 ? (
                    <span
                      data-slot="section-bar-review"
                      className={cn(
                        "absolute inset-y-0 left-0 rounded-full ring-1 ring-background ring-inset",
                        meterFill.warning,
                      )}
                      style={{ width: `${toReview}%` }}
                    />
                  ) : null}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </BentoTile>
  )
}
