import { NextResponse } from "next/server"
import { getSupabaseConfig } from "@/lib/auth/env"
import {
  assuranceStep,
  authError,
  finaliseSession,
  readJson,
  sameOrigin,
} from "@/lib/auth/route-helpers"
import { createSupabaseServerClient } from "@/lib/auth/supabase/server"

type CompleteBody = {
  password?: string
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return authError(403, "forbidden", "This request came from another site.")
  }

  if (!getSupabaseConfig()) {
    return authError(503, "auth_unconfigured", "Authentication is not configured.")
  }

  const body = await readJson<CompleteBody>(request)
  const password = body?.password ?? ""

  if (password.length < 12 || password.length > 128) {
    return authError(422, "validation_error", "Use a password of at least 12 characters.")
  }

  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.auth.updateUser({ password })

  if (error) {
    return authError(401, "invalid_token", "This reset link has expired. Request a new one.")
  }

  const step = await assuranceStep(supabase)

  if (step === "done") return finaliseSession(supabase)

  return NextResponse.json({ step })
}
