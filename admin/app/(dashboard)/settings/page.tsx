import type { Metadata } from "next"
import { SectionStub } from "@/components/shared/section-stub"

export const metadata: Metadata = { title: "Site settings" }

export default function Page() {
  return <SectionStub section="settings" />
}
