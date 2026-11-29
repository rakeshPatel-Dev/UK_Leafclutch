import type { FormValue, FormValues } from "@/lib/types/forms"

export function isFormValues(value: FormValue | undefined): value is FormValues {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function asFormValues(value: FormValue | undefined): FormValues {
  return isFormValues(value) ? value : {}
}

export function asFormValueArray(value: FormValue | undefined): FormValue[] {
  return Array.isArray(value) ? value : []
}

export function asString(value: FormValue | undefined, fallback = ""): string {
  return typeof value === "string" ? value : fallback
}

/** Inputs need a string even when the stored value is a number. */
export function asInputValue(value: FormValue | undefined): string {
  if (typeof value === "string") return value
  if (typeof value === "number") return String(value)
  return ""
}

export function asNumber(value: FormValue | undefined, fallback = 0): number {
  return typeof value === "number" ? value : fallback
}

export function asBoolean(value: FormValue | undefined, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback
}

export function asStringArray(value: FormValue | undefined): string[] {
  return asFormValueArray(value).filter((entry): entry is string => typeof entry === "string")
}

export function cloneValues<T extends FormValues>(values: T): T {
  return structuredClone(values)
}

export function isSameValues(left: FormValues, right: FormValues): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}
