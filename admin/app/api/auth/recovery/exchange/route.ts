import { NextResponse } from "next/server"
import { getSupabaseConfig } from "@/lib/auth/env"
import { authError, readJson, sameOrigin } from "@/lib/auth/route-helpers"
import { createSupabaseServerClient } from "@/lib/auth/supabase/server"

type ExchangeBody = {
  code?: string
  accessToken?: string
  refreshToken?: string
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return authError(403, "forbidden", "This request came from another site.")
  }

  if (!getSupabaseConfig()) {
    return authError(503, "auth_unconfigured", "Authentication is not configured.")
  }

  const body = await readJson<ExchangeBody>(request)

  if (!body) return authError(422, "validation_error", "The reset link is incomplete.")

  const supabase = await createSupabaseServerClient()

  if (body.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(body.code)
    if (error) return authError(401, "invalid_token", "This reset link has expired.")
  } else if (body.accessToken && body.refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: body.accessToken,
      refresh_token: body.refreshToken,
    })
    if (error) return authError(401, "invalid_token", "This reset link has expired.")
  } else {
    return authError(422, "validation_error", "The reset link is incomplete.")
  }

  const response = NextResponse.json({ ok: true })
  response.headers.set("Cache-Control", "no-store")
  return response
}
