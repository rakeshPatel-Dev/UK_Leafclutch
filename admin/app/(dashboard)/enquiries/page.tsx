import type { Metadata } from "next"
import { EnquiriesScreen } from "@/features/enquiries/enquiries-screen"
import { listEnquiries } from "@/lib/api/enquiries"
import { requireRole } from "@/lib/auth/server"

export const metadata: Metadata = { title: "Enquiries" }
export const instant = false

export default async function Page() {
  await requireRole("admin")

  const records = await listEnquiries()

  return <EnquiriesScreen records={records} />
}
