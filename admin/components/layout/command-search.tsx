"use client"

import { Search } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState, type KeyboardEvent } from "react"
import { useSession } from "@/components/providers/session-provider"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { searchPagesForRole, type SearchChild, type SearchPage } from "@/config/search"
import { cn } from "@/lib/utils"

const KEY_CLASS =
  "inline-flex items-center rounded-md border bg-muted px-1.5 py-0.5 font-sans text-sm font-medium text-muted-foreground shadow-[inset_0_-1px_0_var(--border)]"

type Row = {
  key: string
  title: string
  href: string
  meta: string
  depth: 0 | 1
}

function sentenceCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

const KEYWORD_LABELS: Record<string, string> = { gdpr: "GDPR", seo: "SEO" }

function keywordLabel(keyword: string): string {
  return KEYWORD_LABELS[keyword] ?? sentenceCase(keyword)
}

/** Ctrl/⌘ + K palette: a page, then the useful sections and settings inside it. */
export function CommandSearch() {
  const router = useRouter()
  const user = useSession()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [activeIndex, setActiveIndex] = useState(0)
  const pages = useMemo(() => searchPagesForRole(user.role), [user.role])

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    const tokens = trimmed ? trimmed.split(/\s+/).filter(Boolean) : []

    if (!tokens.length) {
      return pages.slice(0, 6).map((page) => ({ page, children: [] as SearchChild[] }))
    }

    const matches = (text: string) => {
      const haystack = text.toLowerCase()
      return tokens.every((token) => haystack.includes(token))
    }

    const matchedPageText = (page: SearchPage) => matches([page.title, page.group].join(" "))

    const groups: { page: SearchPage; children: SearchChild[] }[] = []

    for (const page of pages) {
      if (groups.length === 6) break

      const aliases = page.keywords
        .filter((keyword) => matches(keyword))
        .map((keyword) => ({
          id: `alias-${page.href}-${keyword}`,
          title: keywordLabel(keyword),
          href: page.href,
          keywords: [],
        }))
      const matchedChildren = page.children.filter((child) =>
        matches([child.title, ...child.keywords].join(" ")),
      )

      if (!matchedPageText(page) && aliases.length === 0 && matchedChildren.length === 0) continue

      const children = [...aliases, ...matchedChildren]
        .filter(
          (child, index, all) =>
            all.findIndex((entry) => entry.title.toLowerCase() === child.title.toLowerCase()) ===
            index,
        )
        .slice(0, 5)

      groups.push({ page, children })
    }

    return groups
  }, [pages, query])

  const rows = useMemo<Row[]>(
    () =>
      results.flatMap(({ page, children }): Row[] => [
        { key: page.href, title: page.title, href: page.href, meta: page.group, depth: 0 },
        ...children.map((child): Row => ({
          key: child.id,
          title: child.title,
          href: child.href,
          meta: "",
          depth: 1,
        })),
      ]),
    [results],
  )

  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return

      event.preventDefault()
      setActiveIndex(0)
      setOpen((current) => !current)
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  useEffect(() => {
    const key = rows[activeIndex]?.key
    if (key) document.getElementById(`command-${key}`)?.scrollIntoView({ block: "nearest" })
  }, [activeIndex, rows])

  function choose(href: string) {
    setOpen(false)
    setQuery("")
    setActiveIndex(0)
    router.push(href)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setActiveIndex((index) => Math.min(index + 1, rows.length - 1))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === "Enter") {
      const row = rows[activeIndex]
      if (!row) return

      event.preventDefault()
      choose(row.href)
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label="Search"
        onClick={() => {
          setActiveIndex(0)
          setOpen(true)
        }}
        className="flex h-9 items-center gap-2 rounded-full border border-input px-2.5 text-sm text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 md:w-60 md:px-3.5"
      >
        <Search aria-hidden="true" className="size-4 shrink-0" />
        <span className="hidden md:inline">Search…</span>
        <span className="ml-auto hidden shrink-0 items-center gap-1 md:flex">
          <kbd className={KEY_CLASS}>Ctrl</kbd>
          <kbd className={KEY_CLASS}>K</kbd>
        </span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="max-w-xl gap-0 overflow-hidden p-0"
          aria-describedby={undefined}
        >
          <DialogTitle className="sr-only">Search the admin panel</DialogTitle>
          <div className="flex items-center gap-3 border-b px-4">
            <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            <Input
              autoFocus
              role="combobox"
              aria-label="Search pages, sections and settings"
              aria-expanded="true"
              aria-controls="command-results"
              aria-autocomplete="list"
              aria-activedescendant={
                rows[activeIndex] ? `command-${rows[activeIndex].key}` : undefined
              }
              value={query}
              placeholder="Search pages, sections and settings"
              onChange={(event) => {
                setQuery(event.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={handleKeyDown}
              className="h-14 rounded-none border-0 bg-transparent px-0 focus-visible:ring-0"
            />
            <kbd className={cn(KEY_CLASS, "shrink-0")}>Esc</kbd>
          </div>

          <ul
            id="command-results"
            role="listbox"
            aria-label="Search results"
            className="max-h-80 overflow-y-auto p-2"
          >
            {rows.length === 0 ? (
              <li className="px-3 py-8 text-center text-sm text-muted-foreground">
                No pages, sections or settings match “{query.trim()}”.
              </li>
            ) : (
              rows.map((row, index) => (
                <li key={row.key}>
                  <button
                    type="button"
                    id={`command-${row.key}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    onClick={() => choose(row.href)}
                    onMouseMove={() => setActiveIndex(index)}
                    className={cn(
                      "flex w-full items-center justify-between gap-4 rounded-2xl px-3 py-2.5 text-left text-[15px] outline-none",
                      index === activeIndex
                        ? "bg-accent text-accent-foreground"
                        : "text-foreground",
                      row.depth === 1 && "ml-3 w-[calc(100%-0.75rem)] border-l pl-3",
                    )}
                  >
                    <span className="truncate">{row.title}</span>
                    {row.meta ? (
                      <span className="shrink-0 text-sm text-muted-foreground">{row.meta}</span>
                    ) : null}
                  </button>
                </li>
              ))
            )}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  )
}
