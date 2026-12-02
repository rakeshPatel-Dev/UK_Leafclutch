import type { Metadata } from "next"
import { AuditScreen } from "@/features/auth/audit-screen"
import { listAudit } from "@/lib/api/audit"
import { requireRole } from "@/lib/auth/server"

export const metadata: Metadata = { title: "Audit log" }
export const instant = false

export default async function Page() {
  await requireRole("admin")

  const entries = await listAudit()

  return <AuditScreen entries={entries} />
}
