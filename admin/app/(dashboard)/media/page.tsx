import type { Metadata } from "next"
import { SectionStub } from "@/components/shared/section-stub"

export const metadata: Metadata = { title: "Media" }

export default function Page() {
  return <SectionStub section="media" />
}
