import "server-only"

import { readSupabaseAccessToken } from "@/lib/auth/server"
import { ApiError } from "./errors"
import { apiRequest, type ApiRequestOptions } from "./http"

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
  const token = await readSupabaseAccessToken()

  if (!token) {
    throw new ApiError({
      status: 401,
      code: "invalid_token",
      message: "Sign in again to continue.",
    })
  }

  return apiRequest<T>(path, { ...options, token })
}
