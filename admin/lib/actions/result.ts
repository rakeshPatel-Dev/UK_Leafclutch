import { describeApiError } from "@/lib/api/errors"

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; kind: string }

/** Turn a thrown contract or transport error into copy the screen can render. */
export function actionFailure(error: unknown): ActionResult<never> {
  const presentation = describeApiError(error)

  return { ok: false, message: presentation.description, kind: presentation.kind }
}
