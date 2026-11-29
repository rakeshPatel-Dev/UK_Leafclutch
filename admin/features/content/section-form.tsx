"use client"

import { FieldRenderer } from "@/features/content/field-renderer"
import type { SectionDefinition } from "@/lib/types/fields"
import type { FormValues } from "@/lib/types/forms"

export function SectionForm({
  definition,
  values,
  onChange,
}: {
  definition: SectionDefinition
  values: FormValues
  onChange: (values: FormValues) => void
}) {
  return (
    <form className="h-full rounded-4xl border bg-card lg:flex lg:min-h-0 lg:flex-col lg:overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {definition.groups.map((group) => (
          <div
            key={group.title}
            className="grid gap-6 border-b px-6 py-7 last:border-b-0 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10 lg:px-8"
          >
            <div className="lg:pt-1">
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
                  value={values[field.name]}
                  idPrefix={`section-${definition.key}`}
                  onChange={(next) => onChange({ ...values, [field.name]: next })}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </form>
  )
}
