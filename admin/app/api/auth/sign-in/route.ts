import { NextResponse } from "next/server"
import { recordAuthAudit } from "@/lib/auth/audit"
import { getSupabaseConfig } from "@/lib/auth/env"
import {
  assuranceStep,
  authError,
  finaliseSession,
  readJson,
  sameOrigin,
} from "@/lib/auth/route-helpers"
import { createSupabaseServerClient } from "@/lib/auth/supabase/server"
import { clearFailures, isThrottled, recordFailure, retryAfterSeconds } from "@/lib/auth/throttle"

type SignInBody = {
  email?: string
  password?: string
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return authError(403, "forbidden", "This request came from another site.")
  }

  if (!getSupabaseConfig()) {
    return authError(503, "auth_unconfigured", "Authentication is not configured.")
  }

  const body = await readJson<SignInBody>(request)
  const email = body?.email?.trim().toLowerCase() ?? ""
  const password = body?.password ?? ""

  if (!email.includes("@") || password.length === 0) {
    return authError(422, "validation_error", "Enter your email address and password.")
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown"
  const throttleKey = `${email}|${ip}`

  if (isThrottled(throttleKey)) {
    const retryAfter = retryAfterSeconds(throttleKey)
    const response = authError(
      429,
      "rate_limited",
      "Too many attempts. Wait a few minutes and try again.",
    )
    response.headers.set("Retry-After", String(retryAfter))
    return response
  }

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })

  if (error || !data.user) {
    recordFailure(throttleKey)
    await recordAuthAudit({ event: "sign_in_failed", email, request })
    return authError(401, "invalid_credentials", "The email or password is incorrect.")
  }

  clearFailures(throttleKey)

  const step = await assuranceStep(supabase)

  if (step === "done") return finaliseSession(supabase)
  if (step === "enrol") return NextResponse.json({ step, email })

  return NextResponse.json({ step })
}
