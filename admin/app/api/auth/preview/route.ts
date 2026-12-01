import { NextResponse } from "next/server"
import { previewEnabled } from "@/lib/auth/env"
import { authError, sameOrigin } from "@/lib/auth/route-helpers"
import { setPreviewSession } from "@/lib/auth/server"

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return authError(403, "forbidden", "This request came from another site.")
  }

  if (!previewEnabled()) {
    return authError(404, "not_found", "Preview sign-in is not available.")
  }

  await setPreviewSession()

  return NextResponse.json({ step: "done" })
}
