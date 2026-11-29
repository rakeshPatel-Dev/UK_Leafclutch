import type { Metadata } from "next"
import { SectionStub } from "@/components/shared/section-stub"

export const metadata: Metadata = { title: "Services" }

export default function Page() {
  return <SectionStub section="services" />
}
