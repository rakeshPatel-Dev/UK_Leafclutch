import type { Role } from "@/config/navigation"

export type Session = {
  name: string
  email: string
  role: Role
  initials: string
}

/**
 * Placeholder session until authentication lands. Swap this for the real
 * server session; every role check in the UI reads from here so there is one
 * place to change. The backend remains the only real enforcement.
 */
export const session: Session = {
  name: "Sandesh Thapa",
  email: "sandesh@leafclutch.co.uk",
  role: "admin",
  initials: "ST",
}

export function roleLabel(role: Role): string {
  return role === "admin" ? "Admin" : "Editor"
}
