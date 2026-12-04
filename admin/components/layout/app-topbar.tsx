"use client"

import { usePathname } from "next/navigation"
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

  return (
    <header className="sticky top-3 z-20 mx-4 mt-3 flex h-16 shrink-0 items-center gap-3 rounded-3xl bg-card px-3 shadow-card sm:px-4 lg:mx-6">
      <SidebarTrigger className="-ml-1 size-9 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground" />
      <Separator orientation="vertical" className="h-5" />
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
