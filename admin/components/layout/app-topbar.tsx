"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"
import { CommandSearch } from "@/components/layout/command-search"
import { UserMenu } from "@/components/layout/user-menu"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { findNavItem } from "@/config/navigation"

export function AppTopbar() {
  const pathname = usePathname()
  const current = findNavItem(pathname)

  useEffect(() => {
    function focusPageSearch(event: globalThis.KeyboardEvent) {
      const target = event.target
      const typing =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      if (typing) return

      const isShiftK =
        event.key.toLowerCase() === "k" &&
        event.shiftKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      // "/" is Firefox's native quick-find; claiming it here keeps search in-app.
      const isSlash = event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey
      if (!isShiftK && !isSlash) return

      if (target instanceof Element && target.closest('[role="dialog"]')) return

      const search = document.querySelector<HTMLInputElement>("[data-page-search]:not([disabled])")
      if (!search) return

      event.preventDefault()
      search.focus()
    }

    window.addEventListener("keydown", focusPageSearch)
    return () => window.removeEventListener("keydown", focusPageSearch)
  }, [])

  return (
    <header className="sticky top-3 z-20 mx-4 mt-3 flex h-16 shrink-0 items-center gap-3 rounded-2xl px-3 py-4 backdrop-blur-xl sm:px-4 lg:mx-6">
      <SidebarTrigger className="-ml-1 size-9 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground" />
      <Separator orientation="vertical" className="" />
      <Breadcrumb>
        <BreadcrumbList>
          {current ? (
            <>
              <BreadcrumbItem className="hidden sm:block">
                <span className="text-sm text-muted-foreground">{current.group.label}</span>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden sm:block" />
              <BreadcrumbItem>
                <BreadcrumbPage className="text-sm font-medium">
                  {current.item.title}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </>
          ) : (
            <BreadcrumbItem>
              <BreadcrumbPage className="text-sm font-medium">Not found</BreadcrumbPage>
            </BreadcrumbItem>
          )}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="ml-auto flex items-center gap-2">
        <CommandSearch />
        <UserMenu />
      </div>
    </header>
  )
}
