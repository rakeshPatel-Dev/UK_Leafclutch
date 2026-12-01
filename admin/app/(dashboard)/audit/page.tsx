import type { Metadata } from "next"
import { AuditScreen } from "@/features/auth/audit-screen"
import { requireRole } from "@/lib/auth/server"

export const metadata: Metadata = { title: "Audit log" }

export default async function Page() {
  await requireRole("admin")

  return <AuditScreen />
}
