import { createHash } from "node:crypto"

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const h = vi.hoisted(() => ({
  requireSessionUser: vi.fn(),
  requestMediaUpload: vi.fn(),
  completeMediaUpload: vi.fn(),
}))

vi.mock("@/lib/auth/server", () => ({
  requireSessionUser: h.requireSessionUser,
  setAdminSessionFromResponse: vi.fn(),
}))
vi.mock("@/lib/api/media", () => ({
  requestMediaUpload: h.requestMediaUpload,
  completeMediaUpload: h.completeMediaUpload,
}))

import { POST } from "@/app/api/admin/media/upload/route"
import { ApiError } from "@/lib/api/errors"

const BASE = "https://admin.leafclutch.test"
const UPLOAD_PATH = "/api/admin/media/upload"
const MAX_UPLOAD = 10 * 1024 * 1024
const MAX_BODY = MAX_UPLOAD + 256 * 1024

type MakeRequest = {
  origin?: string | null
  contentLength?: number
  form?: FormData
}

function makeRequest({ origin = BASE, contentLength, form }: MakeRequest = {}) {
  const headers: Record<string, string> = {}
  if (origin !== null) headers.origin = origin
  if (contentLength !== undefined) headers["content-length"] = String(contentLength)

  const request = new Request(`${BASE}${UPLOAD_PATH}`, { method: "POST", headers })
  const formData = vi.spyOn(request, "formData")
  if (form) formData.mockResolvedValue(form)
  else formData.mockRejectedValue(new Error("body must not be read"))

  return { request, formData }
}

function validForm(bytes = "abc", options: { visibility?: string; alt?: string | null } = {}) {
  const form = new FormData()
  form.set("file", new File([bytes], "cat.png", { type: "image/png" }))
  form.set("visibility", options.visibility ?? "public")
  if (options.alt !== null) form.set("alt_text", options.alt ?? "A cat")
  return form
}

beforeEach(() => {
  vi.stubEnv("APP_BASE_URL", BASE)
  h.requireSessionUser.mockResolvedValue({ id: "user-1" })
  h.requestMediaUpload.mockResolvedValue({
    upload_url: "https://storage.test/put/object",
    method: "PUT",
    headers: { "content-type": "image/png" },
    bucket: "media",
    object_key: "object.png",
  })
  h.completeMediaUpload.mockResolvedValue({ id: "media-1" })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe("media upload route guards run before the body is read (A-2)", () => {
  it("rejects a missing Origin without authenticating or parsing", async () => {
    const { request, formData } = makeRequest({ origin: null, form: validForm() })

    const response = await POST(request)

    expect(response.status).toBe(403)
    expect(h.requireSessionUser).not.toHaveBeenCalled()
    expect(formData).not.toHaveBeenCalled()
  })

  it("rejects a foreign Origin without parsing", async () => {
    const { request, formData } = makeRequest({ origin: "https://evil.test", form: validForm() })

    const response = await POST(request)

    expect(response.status).toBe(403)
    expect(formData).not.toHaveBeenCalled()
  })

  it("requires an aal2 session before reading the body", async () => {
    h.requireSessionUser.mockRejectedValue(new Error("NEXT_REDIRECT"))
    const { request, formData } = makeRequest({ form: validForm() })

    await expect(POST(request)).rejects.toThrow("NEXT_REDIRECT")

    expect(h.requireSessionUser).toHaveBeenCalledTimes(1)
    expect(formData).not.toHaveBeenCalled()
  })

  it("rejects an oversized declared Content-Length before reading the body", async () => {
    const { request, formData } = makeRequest({
      contentLength: MAX_BODY + 1,
      form: validForm(),
    })

    const response = await POST(request)

    expect(response.status).toBe(413)
    expect(formData).not.toHaveBeenCalled()
    expect(h.requestMediaUpload).not.toHaveBeenCalled()
  })
})

describe("media upload validates the parsed file (A-2)", () => {
  it("rejects a form with no file", async () => {
    const { request } = makeRequest({ form: new FormData() })

    const response = await POST(request)

    expect(response.status).toBe(422)
    expect(h.requestMediaUpload).not.toHaveBeenCalled()
  })

  it("rejects a file larger than 10 MB", async () => {
    const form = new FormData()
    const file = new File(["x"], "huge.png", { type: "image/png" })
    Object.defineProperty(file, "size", { value: MAX_UPLOAD + 1 })
    form.set("file", file)

    const { request } = makeRequest({ form })

    const response = await POST(request)

    expect(response.status).toBe(413)
    expect(h.requestMediaUpload).not.toHaveBeenCalled()
  })

  it("requires alt text for a public image", async () => {
    const { request } = makeRequest({ form: validForm("abc", { alt: null }) })

    const response = await POST(request)

    expect(response.status).toBe(422)
    expect(h.requestMediaUpload).not.toHaveBeenCalled()
  })

  it("uploads a valid public file and records it", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal("fetch", fetchMock)

    const { request } = makeRequest({ form: validForm("abc") })

    const response = await POST(request)

    expect(response.status).toBe(201)

    const bytes = new TextEncoder().encode("abc")
    const checksum = createHash("sha256").update(bytes).digest("hex")

    expect(h.requestMediaUpload).toHaveBeenCalledWith({
      filename: "cat.png",
      mime_type: "image/png",
      byte_size: 3,
      visibility: "public",
      alt_text: "A cat",
    })
    const [uploadUrl, uploadInit] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(uploadUrl).toBe("https://storage.test/put/object")
    expect(uploadInit.method).toBe("PUT")
    expect(uploadInit.headers).toEqual({ "content-type": "image/png" })
    expect(Array.from(uploadInit.body as Uint8Array)).toEqual(Array.from(bytes))
    expect(h.completeMediaUpload).toHaveBeenCalledWith(
      expect.objectContaining({
        bucket: "media",
        object_key: "object.png",
        original_filename: "cat.png",
        byte_size: 3,
        checksum,
        visibility: "public",
        alt_text: "A cat",
      }),
    )
  })
})

describe("media upload preserves the real API status (A-2 error masking)", () => {
  it("returns 401 rather than flattening it to 400", async () => {
    h.requestMediaUpload.mockRejectedValue(
      new ApiError({ status: 401, code: "unauthenticated", message: "Sign in again." }),
    )
    const { request } = makeRequest({ form: validForm() })

    const response = await POST(request)

    expect(response.status).toBe(401)
  })

  it("returns 400 for an unexpected failure", async () => {
    h.requestMediaUpload.mockRejectedValue(new Error("boom"))
    const { request } = makeRequest({ form: validForm() })

    const response = await POST(request)

    expect(response.status).toBe(400)
  })
})
