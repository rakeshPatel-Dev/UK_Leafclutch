import type { Metadata } from "next"
import { AuditScreen } from "@/features/auth/audit-screen"

export const metadata: Metadata = { title: "Audit log" }

export default function Page() {
  return <AuditScreen />
}
