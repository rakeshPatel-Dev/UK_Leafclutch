import type { Metadata } from "next"
import { SectionsEditor } from "@/features/content/sections-editor"

export const metadata: Metadata = { title: "Page sections" }

export default function Page() {
  return <SectionsEditor />
}
