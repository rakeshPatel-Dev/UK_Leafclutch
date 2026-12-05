import type { Metadata } from "next"
import { EnquiriesScreen } from "@/features/enquiries/enquiries-screen"
import { listEnquiryPage } from "@/lib/api/enquiries"
import { requireRole } from "@/lib/auth/server"

export const metadata: Metadata = { title: "Enquiries" }
export const instant = false

export default async function Page() {
  await requireRole("admin")

  const page = await listEnquiryPage()

  return <EnquiriesScreen initialRecords={page.items} initialCursor={page.nextCursor} />
}
