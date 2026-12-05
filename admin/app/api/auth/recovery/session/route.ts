import { NextResponse } from "next/server"
import { getSupabaseConfig } from "@/lib/auth/env"
import { authError } from "@/lib/auth/route-helpers"
import { createSupabaseServerClient } from "@/lib/auth/supabase/server"

export async function GET() {
  if (!getSupabaseConfig()) {
    return authError(503, "auth_unconfigured", "Authentication is not configured.")
  }

  const supabase = await createSupabaseServerClient()
  // getUser validates the token with Supabase; getSession would report a dead
  // recovery session and show the form only for updateUser to reject it.
  const { data } = await supabase.auth.getUser()
  const email = data.user?.email

  if (!email) return authError(401, "invalid_token", "This reset link has expired.")

  const response = NextResponse.json({ email })
  response.headers.set("Cache-Control", "no-store")
  return response
}
