import type { Metadata } from "next"
import { UsersScreen } from "@/features/auth/users-screen"
import { requireRole } from "@/lib/auth/server"

export const metadata: Metadata = { title: "Users" }

export default async function Page() {
  await requireRole("admin")

  return <UsersScreen />
}
