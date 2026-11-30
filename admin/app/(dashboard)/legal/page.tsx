import type { Metadata } from "next"
import { LegalScreen } from "@/features/policies/legal-screen"

export const metadata: Metadata = { title: "Legal pages" }

export default function Page() {
  return <LegalScreen />
}
