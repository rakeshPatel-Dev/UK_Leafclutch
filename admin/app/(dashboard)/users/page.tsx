import type { Metadata } from "next"
import { UsersScreen } from "@/features/auth/users-screen"
import { listInvites, listUsers } from "@/lib/api/users"
import { requireRole } from "@/lib/auth/server"

export const metadata: Metadata = { title: "Users" }
export const instant = false

export default async function Page() {
  await requireRole("admin")

  const [users, invites] = await Promise.all([listUsers(), listInvites()])

  return <UsersScreen users={users} invites={invites} />
}
