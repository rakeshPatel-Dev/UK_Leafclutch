import type { Metadata } from "next"
import { MediaScreen } from "@/features/content/media-screen"
import { listMedia } from "@/lib/api/media"

export const metadata: Metadata = { title: "Media" }
export const instant = false

export default async function Page() {
  const records = await listMedia()

  return <MediaScreen records={records} />
}
