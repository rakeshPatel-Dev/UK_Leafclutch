import { PageHeader } from "@/components/shared/page-header"
import { sections, type SectionKey } from "@/config/sections"

export function SectionStub({ section }: { section: SectionKey }) {
  const entry = sections[section]
  const Icon = entry.icon

  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader title={entry.title} description={entry.description} badge="Not built yet" />

      <div className="mt-8 max-w-3xl overflow-hidden rounded-2xl bg-card shadow-card">
        <div className="p-7 sm:p-9">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
              <Icon className="size-5" />
            </span>
            <div>
              <h2 className="text-lg font-semibold tracking-[-0.01em] text-primary">
                This screen is next in the build order
              </h2>
              <p className="mt-1.5 max-w-[58ch] text-base text-muted-foreground">
                The shell, tokens and navigation are in place. This screen lands once the shared
                form renderer and API layer exist.
              </p>
            </div>
          </div>

          <div className="mt-8 border-t pt-6">
            <h3 className="text-sm font-medium text-muted-foreground">What it will do</h3>
            <ul className="mt-4 space-y-3">
              {entry.planned.map((item) => (
                <li key={item} className="flex items-start gap-3 text-[15px]">
                  <span
                    aria-hidden="true"
                    className="mt-[9px] size-1.5 shrink-0 rounded-full bg-muted-foreground/40"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {entry.waitingOn ? (
          <div className="flex items-center justify-between gap-4 border-t bg-muted/30 px-7 py-4 sm:px-9">
            <span className="text-sm text-muted-foreground">Waiting on</span>
            <span className="text-sm font-medium">{entry.waitingOn}</span>
          </div>
        ) : null}
      </div>
    </div>
  )
}
