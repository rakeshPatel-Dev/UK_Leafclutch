import type { Metadata } from "next"
import { SectionStub } from "@/components/shared/section-stub"

export const metadata: Metadata = { title: "Projects" }

export default function Page() {
  return <SectionStub section="projects" />
}
