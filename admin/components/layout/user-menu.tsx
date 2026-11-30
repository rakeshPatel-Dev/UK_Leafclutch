"use client"

import { ChevronDown, LogOut } from "lucide-react"
import { useRouter } from "next/navigation"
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
import { roleLabel, session } from "@/lib/auth/session"

export function UserMenu() {
  const router = useRouter()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="flex items-center gap-2.5 rounded-full p-1 pr-2 outline-hidden transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/40"
            aria-label={`Account: ${session.name}`}
          >
            <Avatar className="size-8">
              <AvatarFallback className="bg-secondary text-sm font-medium text-secondary-foreground">
                {session.initials}
              </AvatarFallback>
            </Avatar>
            <span className="hidden text-left leading-tight sm:flex sm:flex-col">
              <span className="text-sm font-medium">{session.name}</span>
              <span className="text-sm text-muted-foreground">{roleLabel(session.role)}</span>
            </span>
            <ChevronDown className="size-4 text-muted-foreground" />
          </button>
        }
      />
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5 px-3 py-2">
            <span className="text-[15px] font-medium text-foreground">{session.name}</span>
            <span className="text-sm font-normal text-muted-foreground">{session.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => router.push("/login")}>
            <LogOut className="size-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
