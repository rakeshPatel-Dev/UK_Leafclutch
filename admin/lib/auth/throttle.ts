const WINDOW_MS = 15 * 60 * 1000
const MAX_FAILURES = 5

type Attempt = {
  count: number
  resetAt: number
}

const attempts = new Map<string, Attempt>()

/**
 * BFF-side failed sign-in throttle.
 *
 * shortcut: process-local memory, so limits are per instance. Move to a shared
 * store (Redis or the platform's rate limiter) when the BFF runs more than one
 * instance.
 */
export function isThrottled(key: string, now = Date.now()): boolean {
  const attempt = attempts.get(key)
  if (!attempt) return false

  if (attempt.resetAt <= now) {
    attempts.delete(key)
    return false
  }

  return attempt.count >= MAX_FAILURES
}

export function recordFailure(key: string, now = Date.now()): void {
  const attempt = attempts.get(key)

  if (!attempt || attempt.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return
  }

  attempts.set(key, { ...attempt, count: attempt.count + 1 })
}

export function clearFailures(key: string): void {
  attempts.delete(key)
}

export function retryAfterSeconds(key: string, now = Date.now()): number {
  const attempt = attempts.get(key)
  if (!attempt) return 0

  return Math.max(1, Math.ceil((attempt.resetAt - now) / 1000))
}
