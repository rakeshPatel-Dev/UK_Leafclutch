import { NextResponse } from "next/server"
import { getSupabaseConfig } from "@/lib/auth/env"
import { adminCookieName, sessionCookieOptions } from "@/lib/auth/session-cookie"
import { createSupabaseServerClient } from "@/lib/auth/supabase/server"

const REASONS = new Set(["expired", "idle", "mfa", "forbidden", "confirm"])

export async function GET(request: Request) {
  const url = new URL(request.url)
  const requested = url.searchParams.get("reason") ?? "expired"
  const reason = REASONS.has(requested) ? requested : "expired"

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      await supabase.auth.signOut()
    } catch {
      // Clearing the BFF cookie below is enough to stop the session.
    }
  }

  const redirectUrl = new URL("/login", url.origin)
  redirectUrl.searchParams.set("reason", reason)

  const response = NextResponse.redirect(redirectUrl)
  response.cookies.set(adminCookieName(), "", sessionCookieOptions(0))
  response.headers.set("Cache-Control", "no-store")

  return response
}
