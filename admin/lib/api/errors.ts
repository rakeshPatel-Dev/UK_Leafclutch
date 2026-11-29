import type { ApiSchemas } from "./types"

export type ApiErrorCode = ApiSchemas["Error"]["code"]
export type ApiFieldErrors = NonNullable<ApiSchemas["Error"]["fields"]>
export type ApiErrorDetails = NonNullable<ApiSchemas["Error"]["details"]>
export type ApiErrorPayload = ApiSchemas["ErrorResponse"]

type ApiErrorInit = {
  status: number
  code: string
  message: string
  fields?: ApiFieldErrors
  details?: ApiErrorDetails
  requestId?: string
  cause?: unknown
}

/**
 * One error type for transport, contract and configuration failures.
 *
 * `status` is 0 when the request never reached the API. The UI can use `code`
 * to decide what to reload, and `fields` to put messages on the right inputs.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields?: ApiFieldErrors
  readonly details?: ApiErrorDetails
  readonly requestId?: string

  constructor({ status, code, message, fields, details, requestId, cause }: ApiErrorInit) {
    super(message, { cause })
    this.name = "ApiError"
    this.status = status
    this.code = code
    this.fields = fields
    this.details = details
    this.requestId = requestId
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function readFieldErrors(value: unknown): ApiFieldErrors | undefined {
  if (!isRecord(value)) return undefined

  const entries = Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  )

  return entries.length > 0 ? Object.fromEntries(entries) : undefined
}

function readDetails(value: unknown): ApiErrorDetails | undefined {
  return isRecord(value) ? value : undefined
}

/** Parse the documented `{error: {...}}` envelope without trusting the body. */
export function isApiErrorPayload(value: unknown): value is ApiErrorPayload {
  if (!isRecord(value) || !isRecord(value.error)) return false

  const error = value.error
  return typeof error.code === "string" && typeof error.message === "string"
}

export function toApiError(status: number, payload: unknown, headerRequestId?: string): ApiError {
  if (isApiErrorPayload(payload)) {
    const { code, message, fields, details, request_id } = payload.error

    return new ApiError({
      status,
      code,
      message,
      fields: readFieldErrors(fields),
      details: readDetails(details),
      requestId: request_id || headerRequestId,
    })
  }

  return new ApiError({
    status,
    code: status >= 500 ? "internal_error" : "malformed_request",
    message:
      status >= 500
        ? "The service is unavailable. Please try again."
        : "The request could not be completed.",
    requestId: headerRequestId,
  })
}
