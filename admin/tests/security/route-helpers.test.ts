import { afterEach, describe, expect, it, vi } from "vitest"

import { clientIp, sameOrigin } from "@/lib/auth/route-helpers"

const BASE = "https://admin.leafclutch.test"

function post(url: string, headers: Record<string, string> = {}): Request {
  return new Request(url, { method: "POST", headers })
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe("sameOrigin (A-4 fail-closed CSRF guard)", () => {
  it("accepts a request whose Origin is the configured base", () => {
    vi.stubEnv("APP_BASE_URL", BASE)

    expect(sameOrigin(post(`${BASE}/api/auth/sign-in`, { origin: BASE }))).toBe(true)
  })

  it("accepts a configured base with a trailing slash", () => {
    vi.stubEnv("APP_BASE_URL", `${BASE}/`)

    expect(sameOrigin(post(`${BASE}/api/auth/sign-in`, { origin: BASE }))).toBe(true)
  })

  it("rejects a missing Origin instead of trusting the caller", () => {
    vi.stubEnv("APP_BASE_URL", BASE)

    expect(sameOrigin(post(`${BASE}/api/auth/sign-in`))).toBe(false)
  })

  it("rejects a foreign Origin", () => {
    vi.stubEnv("APP_BASE_URL", BASE)

    expect(sameOrigin(post(`${BASE}/api/auth/sign-in`, { origin: "https://evil.test" }))).toBe(
      false,
    )
  })

  it("rejects everything when APP_BASE_URL is unset", () => {
    // The old implementation fell back to the Host-derived request URL.
    vi.stubEnv("APP_BASE_URL", "")

    expect(sameOrigin(post(`${BASE}/api/auth/sign-in`, { origin: BASE }))).toBe(false)
  })

  it("rejects everything when APP_BASE_URL is malformed", () => {
    vi.stubEnv("APP_BASE_URL", "not a url")

    expect(sameOrigin(post(`${BASE}/api/auth/sign-in`, { origin: BASE }))).toBe(false)
  })

  it("rejects a literal null Origin", () => {
    vi.stubEnv("APP_BASE_URL", BASE)

    expect(sameOrigin(post(`${BASE}/api/auth/sign-in`, { origin: "null" }))).toBe(false)
  })
})

describe("clientIp (A-3 trusted proxy hop, never the spoofable first value)", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("uses the right-most X-Forwarded-For entry the proxy appended", () => {
    const request = post(`${BASE}/`, { "x-forwarded-for": "1.1.1.1, 2.2.2.2, 203.0.113.7" })

    expect(clientIp(request)).toBe("203.0.113.7")
  })

  it("trims whitespace around the trusted hop", () => {
    const request = post(`${BASE}/`, { "x-forwarded-for": "1.1.1.1 ,  203.0.113.7  " })

    expect(clientIp(request)).toBe("203.0.113.7")
  })

  it("prefers a configured platform header over X-Forwarded-For", () => {
    vi.stubEnv("TRUSTED_IP_HEADER", "cf-connecting-ip")
    const request = post(`${BASE}/`, {
      "cf-connecting-ip": "198.51.100.9",
      "x-forwarded-for": "1.1.1.1, 203.0.113.7",
    })

    expect(clientIp(request)).toBe("198.51.100.9")
  })

  it("falls back to X-Forwarded-For when the platform header is absent", () => {
    vi.stubEnv("TRUSTED_IP_HEADER", "cf-connecting-ip")
    const request = post(`${BASE}/`, { "x-forwarded-for": "1.1.1.1, 203.0.113.7" })

    expect(clientIp(request)).toBe("203.0.113.7")
  })

  it("returns a stable key when no address headers exist", () => {
    expect(clientIp(post(`${BASE}/`))).toBe("unknown")
  })
})
