import { createHash } from "node:crypto"

import { NextResponse } from "next/server"

import { describeApiError } from "@/lib/api/errors"
import { completeMediaUpload, requestMediaUpload } from "@/lib/api/media"

/**
 * Upload a file through the signed Storage URL.
 *
 * A route handler, not a server action: server actions cap the request body
 * at 1 MB, and public images may be up to 10 MB.
 */
export async function POST(request: Request) {
  try {
    const form = await request.formData()
    const file = form.get("file")
    const visibility = form.get("visibility") === "private" ? "private" : "public"
    const alt = form.get("alt_text")
    const altText = typeof alt === "string" && alt.trim().length > 0 ? alt.trim() : null

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: { code: "validation_error", message: "Choose a file to upload." } },
        { status: 422 },
      )
    }

    if (visibility === "public" && !altText) {
      return NextResponse.json(
        {
          error: {
            code: "validation_error",
            message: "Describe the image before uploading it.",
          },
        },
        { status: 422 },
      )
    }

    const bytes = new Uint8Array(await file.arrayBuffer())
    const checksum = createHash("sha256").update(bytes).digest("hex")

    const target = await requestMediaUpload({
      filename: file.name,
      mime_type: file.type || "application/octet-stream",
      byte_size: file.size,
      visibility,
      alt_text: altText,
    })

    const upload = await fetch(target.upload_url, {
      method: target.method,
      headers: target.headers,
      body: bytes,
    })

    if (!upload.ok) {
      return NextResponse.json(
        { error: { code: "dependency_unavailable", message: "Storage did not accept the file." } },
        { status: 503 },
      )
    }

    const media = await completeMediaUpload({
      bucket: target.bucket,
      object_key: target.object_key,
      original_filename: file.name,
      mime_type: file.type || "application/octet-stream",
      byte_size: file.size,
      checksum,
      width: null,
      height: null,
      alt_text: altText,
      visibility,
    })

    return NextResponse.json(media, { status: 201 })
  } catch (error) {
    const presentation = describeApiError(error)

    return NextResponse.json(
      { error: { code: presentation.kind, message: presentation.description } },
      { status: 400 },
    )
  }
}
