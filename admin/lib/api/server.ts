import "server-only"

import { readSupabaseAccessToken } from "@/lib/auth/server"
import { ApiError } from "./errors"
import { apiRequest, apiRequestText, type ApiRequestOptions } from "./http"

/**
 * Call the FastAPI contract with the signed-in staff member's token.
 *
 * Only server code may use this: the browser never receives the Supabase
 * access token. A missing token is treated as an ended session.
 */
export async function authedRequest<T>(
  path: string,
  options: Omit<ApiRequestOptions, "token"> = {},
): Promise<T> {
  const token = await requireToken()

  return apiRequest<T>(path, { ...options, token })
}

/** Same transport as `authedRequest`, for text responses such as CSV. */
export async function authedRequestText(
  path: string,
  options: Omit<ApiRequestOptions, "token"> = {},
): Promise<{ text: string; contentType: string | null; disposition: string | null }> {
  const token = await requireToken()

  return apiRequestText(path, { ...options, token })
}

async function requireToken(): Promise<string> {
  const token = await readSupabaseAccessToken()

  if (!token) {
    throw new ApiError({
      status: 401,
      code: "invalid_token",
      message: "Sign in again to continue.",
    })
  }

  return token
}
