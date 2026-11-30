import type { Metadata } from "next"
import { FaqsScreen } from "@/features/faqs/faqs-screen"

export const metadata: Metadata = { title: "FAQs" }

export default function Page() {
  return <FaqsScreen />
}
