import { NextResponse } from "next/server"
import { getSupabaseConfig } from "@/lib/auth/env"
import { assuranceStep, authError, enrolTotp, sameOrigin } from "@/lib/auth/route-helpers"
import { createSupabaseServerClient } from "@/lib/auth/supabase/server"

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return authError(403, "forbidden", "This request came from another site.")
  }

  if (!getSupabaseConfig()) {
    return authError(503, "auth_unconfigured", "Authentication is not configured.")
  }

  const supabase = await createSupabaseServerClient()
  const step = await assuranceStep(supabase)

  if (step === "mfa") return NextResponse.json({ step: "mfa" })
  if (step === "done") return NextResponse.json({ step: "done" })

  const enrolment = await enrolTotp(supabase)

  if (!enrolment) {
    return authError(503, "dependency_unavailable", "The authenticator could not be set up.")
  }

  return NextResponse.json({ step: "enrol", ...enrolment })
}
