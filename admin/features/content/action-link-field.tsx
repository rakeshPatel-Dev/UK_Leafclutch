"use client"

import { Link2, Plus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { FieldFrame } from "@/features/content/field-frame"
import { asString, isFormValues } from "@/lib/forms"
import type { ActionLinkField as ActionLinkFieldDefinition } from "@/lib/types/fields"
import type { FormValue, FormValues } from "@/lib/types/forms"

/**
 * A label and target pair from the `ActionLink` payload.
 *
 * The API stores this as an object or null, so the editor adds and removes the
 * whole link instead of leaving an empty pair behind.
 */
export function ActionLinkField({
  field,
  value,
  onChange,
  id,
}: {
  field: ActionLinkFieldDefinition
  value: FormValue | undefined
  onChange: (value: FormValue) => void
  id: string
}) {
  const link = isFormValues(value) ? value : null
  const label = asString(link?.label)
  const href = asString(link?.href)

  function update(name: "label" | "href", next: string) {
    const base: FormValues = link ?? { label: "", href: "" }
    onChange({ ...base, [name]: next })
  }

  return (
    <FieldFrame
      id={id}
      label={field.label}
      help={field.help}
      required={field.required}
      requiredAtPublish={field.requiredAtPublish}
    >
      {link ? (
        <div className="rounded-3xl border bg-muted/20 p-3 sm:p-4">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-link-label`} className="text-sm text-muted-foreground">
                Label
              </Label>
              <Input
                id={`${id}-link-label`}
                value={label}
                maxLength={field.labelMaxLength}
                required
                onChange={(event) => update("label", event.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-link-href`} className="text-sm text-muted-foreground">
                Target
              </Label>
              <Input
                id={`${id}-link-href`}
                value={href}
                placeholder={field.hrefPlaceholder ?? "/contact"}
                required
                onChange={(event) => update("href", event.target.value)}
              />
            </div>
          </div>
          {field.optional ? (
            <div className="mt-3 flex justify-end">
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
                <X aria-hidden="true" className="size-4" />
                Remove button
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-dashed bg-muted/20 px-4 py-3">
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <Link2 aria-hidden="true" className="size-4" />
            No button on this section.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange({ label: "", href: "" })}
          >
            <Plus aria-hidden="true" className="size-4" />
            Add button
          </Button>
        </div>
      )}
    </FieldFrame>
  )
}
