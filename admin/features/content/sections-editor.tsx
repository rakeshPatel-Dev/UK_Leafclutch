"use client"

import { LayoutGroup, motion, useReducedMotion } from "framer-motion"
import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { FieldGroupForm } from "@/features/content/field-group-form"
import { useMediaQuery } from "@/hooks/use-media-query"
import { cloneValues, isSameValues } from "@/lib/forms"
import { SECTION_META, SECTION_VALUES } from "@/lib/mock/sections"
import { SECTION_KEYS, type SectionKey } from "@/lib/types/content"
import { SECTION_DEFINITIONS } from "@/config/section-fields"
import type { FormValues } from "@/lib/types/forms"
import { cn } from "@/lib/utils"
import { TabIndicator } from "@/components/shared/tab-indicator"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"

export function SectionsEditor() {
  const [active, setActive] = useState<SectionKey>("hero")
  const [values, setValues] = useState<Record<SectionKey, FormValues>>(() =>
    cloneValues(SECTION_VALUES),
  )
  const [saved, setSaved] = useState<Record<SectionKey, FormValues>>(() =>
    cloneValues(SECTION_VALUES),
  )
  const tabRefs = useRef(new Map<SectionKey, HTMLButtonElement>())
  const reduceMotion = useReducedMotion()
  const verticalTabs = useMediaQuery("(min-width: 1024px)")

  const dirty: Record<SectionKey, boolean> = {
    hero: !isSameValues(values.hero, saved.hero),
    proof: !isSameValues(values.proof, saved.proof),
    services: !isSameValues(values.services, saved.services),
    "not-sure": !isSameValues(values["not-sure"], saved["not-sure"]),
    work: !isSameValues(values.work, saved.work),
    process: !isSameValues(values.process, saved.process),
    about: !isSameValues(values.about, saved.about),
    testimonials: !isSameValues(values.testimonials, saved.testimonials),
    faqs: !isSameValues(values.faqs, saved.faqs),
    contact: !isSameValues(values.contact, saved.contact),
  }
  const hasDirty = SECTION_KEYS.some((key) => dirty[key])

  useEffect(() => {
    if (!hasDirty) return

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ""
    }

    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [hasDirty])

  function saveSection(key: SectionKey) {
    const next = cloneValues(values[key])
    setSaved((current) => ({ ...current, [key]: next }))
  }

  function discardSection(key: SectionKey) {
    setValues((current) => ({ ...current, [key]: cloneValues(saved[key]) }))
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, key: SectionKey) {
    const index = SECTION_KEYS.indexOf(key)
    const forwardKey = verticalTabs ? "ArrowDown" : "ArrowRight"
    const backwardKey = verticalTabs ? "ArrowUp" : "ArrowLeft"
    let nextIndex: number | null = null

    if (event.key === forwardKey) {
      nextIndex = (index + 1) % SECTION_KEYS.length
    } else if (event.key === backwardKey) {
      nextIndex = (index - 1 + SECTION_KEYS.length) % SECTION_KEYS.length
    } else if (event.key === "Home") {
      nextIndex = 0
    } else if (event.key === "End") {
      nextIndex = SECTION_KEYS.length - 1
    } else {
      return
    }

    event.preventDefault()
    const nextKey = SECTION_KEYS[nextIndex]
    setActive(nextKey)
    tabRefs.current.get(nextKey)?.focus()
  }

  const activeDefinition = SECTION_DEFINITIONS[active]
  const activeMeta = SECTION_META[active]

  return (
    <div className="mx-auto flex h-full min-h-0 w-full flex-col lg:overflow-hidden">
      <PageHeader
        title={activeDefinition.title}
        description={activeDefinition.description}
        badge={
          activeMeta.status === "in_review"
            ? "In review"
            : activeMeta.status === "draft"
              ? "Draft"
              : "Published"
        }
        badgeTone={
          activeMeta.status === "in_review"
            ? "warning"
            : activeMeta.status === "draft"
              ? "neutral"
              : "success"
        }
        meta={`Revision ${activeMeta.revision} · ${activeMeta.updatedBy} · ${activeMeta.updatedAt}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={!dirty[active]}
              onClick={() => discardSection(active)}
            >
              Discard
            </Button>
            <Button type="button" disabled={!dirty[active]} onClick={() => saveSection(active)}>
              Save changes
            </Button>
          </div>
        }
      />

      <div className="mt-8 grid min-h-0 gap-6 lg:flex-1 lg:grid-cols-[236px_minmax(0,1fr)] lg:items-stretch lg:gap-8">
        <div className="min-w-0 lg:sticky lg:top-24">
          <div className="overflow-x-auto pb-1 lg:overflow-visible lg:pb-0">
            <div
              role="tablist"
              aria-label="Page sections"
              aria-orientation={verticalTabs ? "vertical" : "horizontal"}
              className="flex w-max gap-1 rounded-full bg-muted p-1 lg:w-full lg:flex-col lg:rounded-3xl lg:p-2"
            >
              <LayoutGroup id="page-section-tabs">
                {SECTION_KEYS.map((key) => {
                  const selected = active === key

                  return (
                    <button
                      key={key}
                      ref={(node) => {
                        if (node) tabRefs.current.set(key, node)
                        else tabRefs.current.delete(key)
                      }}
                      id={`section-tab-${key}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls={`section-panel-${key}`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setActive(key)}
                      onKeyDown={(event) => handleTabKeyDown(event, key)}
                      className={cn(
                        "relative rounded-full px-4 py-2.5 text-left text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 lg:w-full",
                        selected
                          ? "text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {selected ? <TabIndicator layoutId="page-section-tab-pill" /> : null}
                      <span className="relative z-10 flex items-center gap-2">
                        {SECTION_DEFINITIONS[key].title}
                      </span>
                      {dirty[key] ? (
                        <>
                          <motion.span
                            aria-hidden="true"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: reduceMotion ? 0 : 0.18 }}
                            className="absolute bottom-1 left-1/2 z-10 h-0.75 w-4 -translate-x-1/2 rounded-full bg-warning lg:top-1/2 lg:bottom-auto lg:left-2 lg:h-4 lg:w-0.75 lg:translate-x-0 lg:-translate-y-1/2"
                          />
                          <span className="sr-only">Unsaved changes</span>
                        </>
                      ) : null}
                    </button>
                  )
                })}
              </LayoutGroup>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <motion.div
            key={active}
            role="tabpanel"
            id={`section-panel-${active}`}
            aria-labelledby={`section-tab-${active}`}
            tabIndex={0}
            initial={reduceMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.16, ease: "easeOut" }}
            className="outline-none"
          >
            <FieldGroupForm
              groups={activeDefinition.groups}
              values={values[active]}
              idPrefix={`section-${active}`}
              onChange={(next) => setValues((current) => ({ ...current, [active]: next }))}
            />
          </motion.div>
        </div>
      </div>
    </div>
  )
}
