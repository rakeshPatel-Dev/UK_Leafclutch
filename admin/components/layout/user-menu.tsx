"use client"

import { ChevronDown, LoaderCircle, LogOut } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useSession } from "@/components/providers/session-provider"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { roleLabel } from "@/lib/auth/session"

export function UserMenu() {
  const router = useRouter()
  const user = useSession()
  const [pending, setPending] = useState(false)

  async function signOut() {
    if (pending) return

    setPending(true)

    try {
      await fetch("/api/auth/sign-out", { method: "POST" })
    } finally {
      router.replace("/login")
      router.refresh()
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="flex items-center gap-2.5 rounded-full p-1 pr-2 outline-hidden transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/40"
            aria-label={`Account: ${user.name}`}
          >
            <Avatar className="size-8">
              <AvatarFallback className="bg-secondary text-sm font-medium text-secondary-foreground">
                {user.initials}
              </AvatarFallback>
            </Avatar>
            <span className="hidden text-left leading-tight sm:flex sm:flex-col">
              <span className="text-sm font-medium">{user.name}</span>
              <span className="text-sm text-muted-foreground">{roleLabel(user.role)}</span>
            </span>
            <ChevronDown className="size-4 text-muted-foreground" />
          </button>
        }
      />
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5 px-3 py-2">
            <span className="text-[15px] font-medium text-foreground">{user.name}</span>
            <span className="text-sm font-normal text-muted-foreground">{user.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={signOut} disabled={pending}>
            {pending ? (
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <LogOut className="size-4" />
            )}
            Sign out
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
