import "server-only"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { cache } from "react"
import { isApiError } from "@/lib/api/errors"
import { apiRequest } from "@/lib/api/http"
import type { AuthSessionResponse } from "@/lib/api/types"
import type { Role } from "@/config/navigation"
import { previewEnabled } from "@/lib/auth/env"
import { PREVIEW_USER, toSessionUser, type SessionUser } from "@/lib/auth/session"
import {
  INVITE_TOKEN_COOKIE,
  adminCookieName,
  inviteCookieOptions,
  isExpired,
  sessionCookieOptions,
  signSession,
  verifySession,
  type AdminSession,
} from "@/lib/auth/session-cookie"
import { createSupabaseServerClient } from "@/lib/auth/supabase/server"

function idleSeconds(idleExpiresAt: string): number {
  const parsed = Date.parse(idleExpiresAt)
  if (Number.isNaN(parsed)) return 60 * 60 * 12

  return Math.max(1, Math.floor((parsed - Date.now()) / 1000))
}

export async function readAdminSession(): Promise<AdminSession | null> {
  const store = await cookies()
  const session = verifySession(store.get(adminCookieName())?.value)

  // Route handlers bypass the proxy, so the signed cookie's own expiry must be
  // enforced here too. Reading cookies already opts this render into request time.
  if (!session || isExpired(session)) return null

  return session
}

export async function setAdminSessionFromResponse(result: AuthSessionResponse): Promise<void> {
  const store = await cookies()
  const maxAge = idleSeconds(result.session.idle_expires_at)

  store.set(
    adminCookieName(),
    signSession({
      sub: result.user.id,
      aal: result.session.aal,
      exp: Math.floor(Date.now() / 1000) + maxAge,
    }),
    sessionCookieOptions(maxAge),
  )
}

export async function setPreviewSession(): Promise<void> {
  const store = await cookies()
  const maxAge = 60 * 60 * 12

  store.set(
    adminCookieName(),
    signSession({
      sub: PREVIEW_USER.id,
      aal: "aal2",
      exp: Math.floor(Date.now() / 1000) + maxAge,
    }),
    sessionCookieOptions(maxAge),
  )
}

export async function clearAdminSession(): Promise<void> {
  const store = await cookies()
  store.set(adminCookieName(), "", sessionCookieOptions(0))
}

export async function readInviteToken(): Promise<string | null> {
  const store = await cookies()
  return store.get(INVITE_TOKEN_COOKIE)?.value ?? null
}

export async function clearInviteToken(): Promise<void> {
  const store = await cookies()
  store.set(INVITE_TOKEN_COOKIE, "", inviteCookieOptions(0))
}

export async function readSupabaseAccessToken(): Promise<string | null> {
  // A preview session has no Supabase token. Preview is local-only and never
  // reachable in production, so it may call a stub or development API with the
  // token from `AUTH_PREVIEW_API_TOKEN`; unset, the API stays unreachable.
  if (previewEnabled()) return process.env.AUTH_PREVIEW_API_TOKEN || null

  const supabase = await createSupabaseServerClient()
  const { data } = await supabase.auth.getSession()

  return data.session?.access_token ?? null
}

/**
 * Resolve the signed-in staff user from the BFF cookie and `GET /auth/me`.
 *
 * `cache` dedupes the call within one render, so a layout and a page guard do
 * not produce two requests. The backend remains the authority on role.
 */
export const requireSessionUser = cache(async (): Promise<SessionUser> => {
  // The Supabase client reads the clock, which Cache Components forbids while
  // prerendering. Mark this render as request-time before any token work.
  await connection()

  const admin = await readAdminSession()

  if (!admin) redirect("/api/auth/session-error?reason=expired")

  if (previewEnabled() && admin.sub === PREVIEW_USER.id) return PREVIEW_USER

  if (admin.aal !== "aal2") redirect("/api/auth/session-error?reason=mfa")

  const token = await readSupabaseAccessToken()

  if (!token) redirect("/api/auth/session-error?reason=expired")

  try {
    const result = await apiRequest<AuthSessionResponse>("/auth/me", { token })

    if (result.session.aal !== "aal2") {
      redirect("/api/auth/session-error?reason=mfa")
    }

    return toSessionUser(result.user)
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 401) {
        redirect(
          `/api/auth/session-error?reason=${error.code === "session_idle" ? "idle" : "expired"}`,
        )
      }
      if (error.status === 403 && error.code === "mfa_required") {
        redirect("/api/auth/session-error?reason=mfa")
      }
      if (error.status === 403) redirect("/no-access")
    }

    throw error
  }
})

export async function requireRole(role: Role): Promise<SessionUser> {
  const user = await requireSessionUser()

  if (user.role !== role) redirect("/no-access")

  return user
}
