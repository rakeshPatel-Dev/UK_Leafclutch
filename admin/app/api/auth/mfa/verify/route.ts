import { NextResponse } from "next/server"
import { getSupabaseConfig } from "@/lib/auth/env"
import {
  authError,
  clientIp,
  finaliseSession,
  readJson,
  sameOrigin,
} from "@/lib/auth/route-helpers"
import { createSupabaseServerClient } from "@/lib/auth/supabase/server"
import { clearFailures, isThrottled, recordFailure, retryAfterSeconds } from "@/lib/auth/throttle"

type VerifyBody = {
  code?: string
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return authError(403, "forbidden", "This request came from another site.")
  }

  const throttleKey = `mfa:${clientIp(request)}`
  if (isThrottled(throttleKey)) {
    const response = authError(
      429,
      "rate_limited",
      "Too many attempts. Wait a few minutes and try again.",
    )
    response.headers.set("Retry-After", String(retryAfterSeconds(throttleKey)))
    return response
  }

  if (!getSupabaseConfig()) {
    return authError(503, "auth_unconfigured", "Authentication is not configured.")
  }

  const body = await readJson<VerifyBody>(request)
  const code = body?.code?.trim() ?? ""

  if (!/^\d{6}$/.test(code)) {
    return authError(422, "validation_error", "Enter all six digits from your authenticator app.")
  }

  const supabase = await createSupabaseServerClient()
  const { data: factors } = await supabase.auth.mfa.listFactors()
  // First enrolment verifies the unverified factor; later sign-ins use the
  // verified one. Without the fallback a new authenticator can never be saved.
  const factor =
    factors?.all.find(
      (candidate) => candidate.factor_type === "totp" && candidate.status === "verified",
    ) ??
    factors?.all.find(
      (candidate) => candidate.factor_type === "totp" && candidate.status === "unverified",
    )

  if (!factor) return NextResponse.json({ step: "enrol" })

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code,
  })

  if (error) {
    recordFailure(throttleKey)
    return authError(401, "invalid_code", "That code was not accepted. Try the next one.")
  }

  clearFailures(throttleKey)

  return finaliseSession(supabase)
}
