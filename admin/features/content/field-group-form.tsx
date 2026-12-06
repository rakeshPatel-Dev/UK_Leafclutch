"use client"

import { FieldRenderer } from "@/features/content/field-renderer"
import { getFieldValue, setFieldValue } from "@/lib/forms"
import type { FieldGroup } from "@/lib/types/fields"
import type { FormValue, FormValues } from "@/lib/types/forms"
import { cn } from "@/lib/utils"

function formatValue(value: FormValue | undefined): string {
  if (value === undefined || value === null || value === "") return "empty"
  if (Array.isArray(value)) {
    return value.length === 0 ? "empty" : value.map((entry) => formatValue(entry)).join(", ")
  }
  if (typeof value === "object") return JSON.stringify(value)
  if (typeof value === "boolean") return value ? "Yes" : "No"
  return String(value)
}

function isEmptyValue(value: FormValue | undefined): boolean {
  return (
    value === undefined ||
    value === null ||
    value === "" ||
    (Array.isArray(value) && value.length === 0)
  )
}

/** Compare one field between two versions; null means unchanged. */
function diffState(
  current: FormValue | undefined,
  previous: FormValue | undefined,
): "added" | "removed" | "changed" | null {
  if (JSON.stringify(current ?? null) === JSON.stringify(previous ?? null)) return null
  if (isEmptyValue(current)) return isEmptyValue(previous) ? null : "removed"
  if (isEmptyValue(previous)) return "added"
  return "changed"
}

/** One card of grouped fields, used by every editor screen. */
export function FieldGroupForm({
  groups,
  values,
  idPrefix,
  onChange,
  previousValues,
  embedded = false,
}: {
  groups: readonly FieldGroup[]
  values: FormValues
  idPrefix: string
  onChange: (values: FormValues) => void
  /** Set for a read-only version snapshot to tint added and removed fields. */
  previousValues?: FormValues
  /** Size to content for use inside a sheet or dialog that already scrolls. */
  embedded?: boolean
}) {
  return (
    <form
      className={cn(
        "@container",
        embedded
          ? ""
          : "h-full rounded-2xl bg-card shadow-card lg:flex lg:min-h-0 lg:flex-col lg:overflow-hidden",
      )}
    >
      <div className={cn(!embedded && "min-h-0 flex-1 overflow-y-auto")}>
        {groups.map((group) => (
          <div
            key={group.title}
            className={cn(
              "border-b last:border-b-0",
              embedded
                ? "px-0 py-0 first:pt-0 last:pb-0"
                : "grid gap-6 px-6 py-7 @2xl:grid-cols-[220px_minmax(0,1fr)] @2xl:gap-10 @2xl:px-8",
            )}
          >
            <div className={cn(!embedded && "@2xl:pt-1")}>
              <h3 className="text-[15px] font-semibold tracking-[-0.01em]">{group.title}</h3>
              {group.description ? (
                <p className="mt-1.5 text-sm text-pretty text-muted-foreground">
                  {group.description}
                </p>
              ) : null}
            </div>

            <div className={cn("grid min-w-0 gap-6", embedded && "mt-4 gap-5 @md:grid-cols-2")}>
              {group.fields.map((field) => {
                const current = getFieldValue(values, field.name)
                const previous = previousValues
                  ? getFieldValue(previousValues, field.name)
                  : undefined
                const state = previousValues ? diffState(current, previous) : null

                return (
                  <div
                    key={field.name}
                    className={cn(
                      state ? "rounded-lg p-3 ring-1" : undefined,
                      state === "added" || state === "changed"
                        ? "bg-success/5 ring-success/25"
                        : state === "removed"
                          ? "bg-destructive/5 ring-destructive/25"
                          : undefined,
                    )}
                  >
                    {state === "changed" ? (
                      <p className="mb-2 flex items-start gap-2 rounded-lg bg-destructive/10 px-2.5 py-1.5 text-sm text-destructive">
                        <span aria-hidden="true" className="font-mono leading-5 select-none">
                          −
                        </span>
                        <span className="line-through decoration-destructive/50">
                          {formatValue(previous)}
                        </span>
                      </p>
                    ) : null}
                    <FieldRenderer
                      field={field}
                      value={state === "removed" ? previous : current}
                      idPrefix={idPrefix}
                      onChange={(next) => onChange(setFieldValue(values, field.name, next))}
                    />
                    {state === "added" ? (
                      <p className="mt-2 flex items-center gap-2 text-sm font-medium text-success">
                        <span aria-hidden="true" className="font-mono select-none">
                          +
                        </span>
                        Added in this version
                      </p>
                    ) : null}
                    {state === "removed" ? (
                      <p className="mt-2 flex items-center gap-2 text-sm font-medium text-destructive">
                        <span aria-hidden="true" className="font-mono select-none">
                          −
                        </span>
                        Removed in this version
                      </p>
                    ) : null}
                    {state === "changed" ? (
                      <p className="mt-2 flex items-center gap-2 text-sm font-medium text-success">
                        <span aria-hidden="true" className="font-mono select-none">
                          +
                        </span>
                        Updated in this version
                      </p>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </form>
  )
}
