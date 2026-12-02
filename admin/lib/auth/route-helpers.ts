import "server-only"

import { NextResponse } from "next/server"
import type { SupabaseClient } from "@supabase/supabase-js"
import { isApiError } from "@/lib/api/errors"
import { apiRequest } from "@/lib/api/http"
import type { AuthSessionResponse } from "@/lib/api/types"
import { setAdminSessionFromResponse } from "@/lib/auth/server"

export type AssuranceStep = "done" | "mfa" | "enrol"

export async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T
  } catch {
    return null
  }
}

export function authError(status: number, code: string, message: string): NextResponse {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        request_id: crypto.randomUUID(),
      },
    },
    { status },
  )
}

/**
 * Same-origin check for the BFF's own form posts. SameSite=Lax already blocks
 * the session cookie cross-site; this also stops login CSRF on the public
 * routes. A missing Origin is allowed for same-origin navigations and tests.
 */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin")
  if (!origin) return true

  const expected = process.env.APP_BASE_URL
    ? new URL(process.env.APP_BASE_URL).origin
    : new URL(request.url).origin

  return origin === expected
}

/** Tell the sign-in screen whether the session needs MFA or first-time TOTP. */
export async function assuranceStep(supabase: SupabaseClient): Promise<AssuranceStep> {
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()

  if (data?.currentLevel === "aal2") return "done"
  if (data?.nextLevel === "aal2") return "mfa"

  return "enrol"
}

export async function enrolTotp(
  supabase: SupabaseClient,
): Promise<{ qrCode: string; secret: string } | null> {
  const { data: factors } = await supabase.auth.mfa.listFactors()
  const unverified = factors?.all.find(
    (factor) => factor.factor_type === "totp" && factor.status === "unverified",
  )

  if (unverified) {
    await supabase.auth.mfa.unenroll({ factorId: unverified.id })
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Leafclutch admin",
  })

  if (error || !data) return null

  return {
    qrCode: qrDataUrl(data.totp.qr_code),
    secret: data.totp.secret,
  }
}

/**
 * `qr_code` arrives either as raw SVG or as an SVG data URL, depending on the
 * auth server. Normalise it to one base64 data URL so the image always renders.
 */
function qrDataUrl(value: string): string {
  if (value.startsWith("data:image/svg+xml;base64,")) return value

  const svg = value.startsWith("data:") ? value.slice(value.indexOf(",") + 1) : value

  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`
}

/**
 * Exchange the Supabase session for the backend's session record, then set
 * the signed BFF cookie. The backend only accepts `aal2` for admin work.
 */
export async function finaliseSession(supabase: SupabaseClient): Promise<NextResponse> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  if (!token) return authError(401, "invalid_token", "Sign in again to continue.")

  try {
    const result = await apiRequest<AuthSessionResponse>("/auth/session", {
      method: "POST",
      token,
    })

    if (result.session.aal !== "aal2") {
      return authError(403, "mfa_required", "Two-step verification is required.")
    }

    await setAdminSessionFromResponse(result)

    return NextResponse.json({ step: "done" })
  } catch (error) {
    if (isApiError(error)) {
      return authError(error.status || 503, error.code, error.message)
    }

    throw error
  }
}
