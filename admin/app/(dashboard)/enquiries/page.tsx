import type { Metadata } from "next"
import { EnquiriesScreen } from "@/features/enquiries/enquiries-screen"

export const metadata: Metadata = { title: "Enquiries" }

export default function Page() {
  return <EnquiriesScreen />
}
