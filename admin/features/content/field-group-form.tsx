"use client"

import { FieldRenderer } from "@/features/content/field-renderer"
import { getFieldValue, setFieldValue } from "@/lib/forms"
import type { FieldGroup } from "@/lib/types/fields"
import type { FormValues } from "@/lib/types/forms"

/** One card of grouped fields, used by every editor screen. */
export function FieldGroupForm({
  groups,
  values,
  idPrefix,
  onChange,
}: {
  groups: readonly FieldGroup[]
  values: FormValues
  idPrefix: string
  onChange: (values: FormValues) => void
}) {
  return (
    <form className="@container h-full rounded-[20px] bg-card shadow-card lg:flex lg:min-h-0 lg:flex-col lg:overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {groups.map((group) => (
          <div
            key={group.title}
            className="grid gap-6 border-b px-6 py-7 last:border-b-0 @2xl:grid-cols-[220px_minmax(0,1fr)] @2xl:gap-10 @2xl:px-8"
          >
            <div className="@2xl:pt-1">
              <h3 className="text-[15px] font-semibold tracking-[-0.01em]">{group.title}</h3>
              {group.description ? (
                <p className="mt-1.5 text-sm text-pretty text-muted-foreground">
                  {group.description}
                </p>
              ) : null}
            </div>

            <div className="grid min-w-0 gap-6">
              {group.fields.map((field) => (
                <FieldRenderer
                  key={field.name}
                  field={field}
                  value={getFieldValue(values, field.name)}
                  idPrefix={idPrefix}
                  onChange={(next) => onChange(setFieldValue(values, field.name, next))}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </form>
  )
}
