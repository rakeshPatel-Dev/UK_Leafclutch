import { describe, expect, it } from "vitest"
import { ApiError, describeApiError } from "@/lib/api/errors"

function apiError(status: number, code: string, message = "Backend message") {
  return new ApiError({ status, code, message, requestId: "req-123" })
}

describe("describeApiError", () => {
  it("sends an expired session to sign-in", () => {
    const view = describeApiError(apiError(401, "invalid_token"))

    expect(view).toMatchObject({ kind: "unauthenticated", action: "sign-in" })
    expect(view.reference).toBe("req-123")
  })

  it("names the 12-hour idle timeout", () => {
    expect(describeApiError(apiError(401, "session_idle"))).toMatchObject({
      kind: "idle",
      title: "Signed out after 12 hours",
      action: "sign-in",
    })
  })

  it("sends a failed MFA check back to sign-in", () => {
    expect(describeApiError(apiError(403, "mfa_required"))).toMatchObject({
      kind: "mfa",
      action: "sign-in",
    })
  })

  it("sends a forbidden role back to the dashboard", () => {
    expect(describeApiError(apiError(403, "forbidden"))).toMatchObject({
      kind: "forbidden",
      action: "dashboard",
    })
  })

  it("asks for a reload on a version conflict", () => {
    expect(describeApiError(apiError(409, "version_conflict"))).toMatchObject({
      kind: "conflict",
      action: "reload",
    })
  })

  it("keeps the contract message for a blocked approval", () => {
    const view = describeApiError(apiError(409, "approval_required", "Approval is required."))

    expect(view).toMatchObject({
      kind: "conflict",
      title: "Approval required",
      description: "Approval is required.",
      action: "none",
    })
  })

  it("offers a retry when the dependency is unavailable", () => {
    expect(describeApiError(apiError(503, "dependency_unavailable"))).toMatchObject({
      kind: "unavailable",
      action: "retry",
    })
  })

  it("offers a retry for network and timeout failures", () => {
    expect(describeApiError(apiError(0, "network_error"))).toMatchObject({
      kind: "network",
      action: "retry",
    })
    expect(describeApiError(apiError(0, "request_timeout"))).toMatchObject({
      title: "The service took too long",
      action: "retry",
    })
  })

  it("falls back for an unknown failure", () => {
    expect(describeApiError(new Error("boom"))).toMatchObject({
      kind: "unknown",
      title: "Something went wrong",
      action: "retry",
    })
  })
})
