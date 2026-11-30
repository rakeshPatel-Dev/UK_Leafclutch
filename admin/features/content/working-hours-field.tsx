"use client"

import { SwitchControl } from "@/components/shared/switch-control"
import { Input } from "@/components/ui/input"
import { FieldFrame } from "@/features/content/field-frame"
import { asBoolean, asFormValueArray, asFormValues, asString } from "@/lib/forms"
import type { WorkingHoursField as WorkingHoursFieldDefinition } from "@/lib/types/fields"
import type { FormValue, FormValues } from "@/lib/types/forms"

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const

function rowsFrom(value: FormValue | undefined): FormValues[] {
  const existing = asFormValueArray(value).map(asFormValues)

  return DAYS.map((day) => {
    const row = existing.find((entry) => asString(entry.day) === day)

    return (
      row ?? {
        day,
        closed: day === "Saturday" || day === "Sunday",
        opens: "09:00",
        closes: "17:30",
      }
    )
  })
}

/** Seven fixed rows, so the API always receives one working hour per day. */
export function WorkingHoursField({
  field,
  value,
  onChange,
  id,
}: {
  field: WorkingHoursFieldDefinition
  value: FormValue | undefined
  onChange: (value: FormValue) => void
  id: string
}) {
  const rows = rowsFrom(value)

  function update(day: string, patch: FormValues) {
    onChange(rows.map((row) => (asString(row.day) === day ? { ...row, ...patch } : row)))
  }

  return (
    <FieldFrame
      id={id}
      label={field.label}
      help={field.help}
      required={field.required}
      requiredAtPublish={field.requiredAtPublish}
    >
      <div
        role="group"
        aria-labelledby={`${id}-label`}
        className="overflow-hidden rounded-3xl border"
      >
        {rows.map((row) => {
          const day = asString(row.day)
          const closed = asBoolean(row.closed)

          return (
            <div
              key={day}
              className="flex flex-wrap items-center gap-3 border-b px-4 py-3 last:border-b-0"
            >
              <span className="w-24 shrink-0 text-[15px] font-medium">{day}</span>
              <SwitchControl
                id={`${id}-${day.toLowerCase()}`}
                checked={!closed}
                label={closed ? "Closed" : "Open"}
                onChange={(open) => update(day, { closed: !open })}
              />
              <div className="flex items-center gap-2">
                <Input
                  type="time"
                  aria-label={`${day} opens`}
                  className="w-28"
                  value={asString(row.opens)}
                  disabled={closed}
                  onChange={(event) => update(day, { opens: event.target.value })}
                />
                <span aria-hidden="true" className="text-sm text-muted-foreground">
                  to
                </span>
                <Input
                  type="time"
                  aria-label={`${day} closes`}
                  className="w-28"
                  value={asString(row.closes)}
                  disabled={closed}
                  onChange={(event) => update(day, { closes: event.target.value })}
                />
              </div>
            </div>
          )
        })}
      </div>
    </FieldFrame>
  )
}
