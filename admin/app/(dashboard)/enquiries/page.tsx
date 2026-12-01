import type { Metadata } from "next"
import { EnquiriesScreen } from "@/features/enquiries/enquiries-screen"
import { requireRole } from "@/lib/auth/server"

export const metadata: Metadata = { title: "Enquiries" }

export default async function Page() {
  await requireRole("admin")

  return <EnquiriesScreen />
}
