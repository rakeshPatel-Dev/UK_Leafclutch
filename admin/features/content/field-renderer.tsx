"use client"

import { Image as ImageIcon, Link2, Lock } from "lucide-react"
import { ActionLinkField } from "@/features/content/action-link-field"
import { FieldFrame } from "@/features/content/field-frame"
import { MediaField } from "@/features/content/media-field"
import { RecordListField } from "@/features/content/record-list-field"
import { RecordPickerField } from "@/features/content/record-picker-field"
import { SectionItemsField } from "@/features/content/section-items-field"
import { SourceLink } from "@/features/content/source-link"
import { StringListField } from "@/features/content/string-list-field"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { asBoolean, asInputValue, asString, asStringArray } from "@/lib/forms"
import { SECTION_ITEM_RECORDS } from "@/lib/mock/records"
import type { FieldDefinition } from "@/lib/types/fields"
import type { FormValue } from "@/lib/types/forms"
import { cn } from "@/lib/utils"

function describedBy(id: string, field: FieldDefinition): string | undefined {
  const ids = [
    field.help ? `${id}-help` : null,
    "maxLength" in field && typeof field.maxLength === "number" ? `${id}-count` : null,
  ].filter((entry): entry is string => entry !== null)

  return ids.length > 0 ? ids.join(" ") : undefined
}

function SwitchControl({
  id,
  checked,
  describedBy,
  disabled,
  label,
  onChange,
}: {
  id: string
  checked: boolean
  describedBy?: string
  disabled?: boolean
  label: string
  onChange: (checked: boolean) => void
}) {
  return (
    <div
      onClick={(e) => {
        e.preventDefault()
        onChange(!checked)
      }}
      aria-label="click to toggle"
      className="flex cursor-pointer items-center gap-3 rounded-full border bg-muted/20 px-3 py-1.5"
    >
      <span className="text-sm text-muted-foreground">
        {label}
        {disabled ? " · Read only" : ""}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={describedBy}
        disabled={disabled}
        // onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50",
          checked ? "border-primary bg-primary" : "border-input bg-muted",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "size-5 rounded-full bg-background shadow-sm transition-transform",
            checked ? "translate-x-6" : "translate-x-1",
          )}
        />
      </button>
    </div>
  )
}

export function FieldRenderer({
  field,
  value,
  onChange,
  idPrefix,
}: {
  field: FieldDefinition
  value: FormValue | undefined
  onChange: (value: FormValue) => void
  idPrefix: string
}) {
  const id = `${idPrefix}-${field.name}`
  const described = describedBy(id, field)

  switch (field.control) {
    case "text":
    case "email":
    case "url":
    case "date":
    case "number": {
      const inputValue = field.control === "number" ? asInputValue(value) : asString(value)

      return (
        <FieldFrame
          id={id}
          label={field.label}
          labelFor={id}
          help={field.help}
          required={field.required}
          requiredAtPublish={field.requiredAtPublish}
          maxLength={field.control === "number" ? undefined : field.maxLength}
          length={field.control === "number" ? undefined : inputValue.length}
        >
          <Input
            id={id}
            type={field.control}
            value={inputValue}
            placeholder={field.placeholder}
            maxLength={field.control === "number" ? undefined : field.maxLength}
            min={field.control === "number" ? field.min : undefined}
            max={field.control === "number" ? field.max : undefined}
            step={field.control === "number" ? field.step : undefined}
            required={field.required}
            readOnly={field.readOnly}
            aria-describedby={described}
            onChange={(event) => {
              if (field.control === "number") {
                const next = event.target.value
                onChange(next === "" ? "" : Number(next))
                return
              }

              onChange(event.target.value)
            }}
          />
        </FieldFrame>
      )
    }

    case "textarea": {
      const inputValue = asString(value)

      return (
        <FieldFrame
          id={id}
          label={field.label}
          labelFor={id}
          help={field.help}
          required={field.required}
          requiredAtPublish={field.requiredAtPublish}
          maxLength={field.maxLength}
          length={inputValue.length}
        >
          <Textarea
            id={id}
            rows={field.rows ?? 3}
            value={inputValue}
            placeholder={field.placeholder}
            maxLength={field.maxLength}
            required={field.required}
            readOnly={field.readOnly}
            aria-describedby={described}
            onChange={(event) => onChange(event.target.value)}
          />
        </FieldFrame>
      )
    }

    case "fixed-text":
      return (
        <FieldFrame id={id} label={field.label} help={field.help}>
          <p
            role="group"
            aria-labelledby={`${id}-label`}
            className="rounded-full border border-dashed bg-muted/30 px-4 py-2.5 text-[15px] text-muted-foreground"
          >
            {field.value}
          </p>
        </FieldFrame>
      )

    case "fixed-link":
      return (
        <FieldFrame id={id} label={field.label} help={field.help}>
          <div
            role="group"
            aria-labelledby={`${id}-label`}
            className="flex h-11 items-center gap-2 rounded-full border border-dashed bg-muted/30 px-4 text-[15px] text-muted-foreground"
          >
            <Link2 aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">{field.href}</span>
            <span className="ml-auto shrink-0 rounded-full bg-background px-2.5 py-1 text-sm">
              Fixed
            </span>
          </div>
        </FieldFrame>
      )

    case "action-link":
      return <ActionLinkField field={field} value={value} onChange={onChange} id={id} />

    case "note":
      return (
        <FieldFrame id={id} label={field.label} help={field.help}>
          <div
            role="group"
            aria-labelledby={`${id}-label`}
            aria-describedby={described}
            className="rounded-2xl border border-dashed bg-muted/20 p-4"
          >
            <p className="text-sm text-pretty text-muted-foreground">{field.text}</p>
            {field.link ? (
              <SourceLink href={field.link.href} className="mt-1 -ml-2">
                {field.link.label}
              </SourceLink>
            ) : null}
          </div>
        </FieldFrame>
      )

    case "switch": {
      const checked = asBoolean(value, field.defaultValue ?? false)

      return (
        <FieldFrame id={id} label={field.label} labelFor={id} help={field.help}>
          <SwitchControl
            id={id}
            checked={checked}
            describedBy={described}
            disabled={field.readOnly}
            label={checked ? "On" : "Off"}
            onChange={onChange}
          />
        </FieldFrame>
      )
    }

    case "toggle": {
      const current = asString(value, field.defaultValue ?? field.off.value)
      const checked = current === field.on.value

      return (
        <FieldFrame id={id} label={field.label} labelFor={id} help={field.help}>
          <span className="flex items-center justify-between text-sm text-muted-foreground">
            The content will be {checked ? "visible" : "hidden"} on the website.
            <SwitchControl
              id={id}
              checked={checked}
              describedBy={described}
              disabled={field.readOnly}
              label={checked ? field.on.label : field.off.label}
              onChange={(next) => onChange(next ? field.on.value : field.off.value)}
            />
          </span>
        </FieldFrame>
      )
    }

    case "select":
      return (
        <FieldFrame
          id={id}
          label={field.label}
          labelFor={id}
          help={field.help}
          required={field.required}
          requiredAtPublish={field.requiredAtPublish}
        >
          <NativeSelect
            id={id}
            value={asString(value, field.defaultValue ?? "")}
            required={field.required}
            aria-describedby={described}
            onChange={(event) => onChange(event.target.value)}
          >
            <option value="" disabled={field.required}>
              Choose an option
            </option>
            {field.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        </FieldFrame>
      )

    case "string-list":
      return <StringListField field={field} value={value} onChange={onChange} id={id} />

    case "section-items":
      return <SectionItemsField field={field} value={value} onChange={onChange} id={id} />

    case "record-list":
      return (
        <RecordListField
          field={field}
          value={value}
          onChange={onChange}
          id={id}
          renderField={(nestedField, nestedValue, nestedOnChange, prefix) => (
            <FieldRenderer
              field={nestedField}
              value={nestedValue}
              onChange={nestedOnChange}
              idPrefix={prefix}
            />
          )}
        />
      )

    case "media":
      return <MediaField field={field} value={value} onChange={onChange} id={id} />

    case "record-picker":
      return <RecordPickerField field={field} value={value} onChange={onChange} id={id} />

    case "read-only-list": {
      const items =
        field.source === "published_service_titles"
          ? SECTION_ITEM_RECORDS.service.map((record) => record.title)
          : asStringArray(value)

      return (
        <FieldFrame id={id} label={field.label} help={field.help}>
          <div
            role="group"
            aria-labelledby={`${id}-label`}
            aria-describedby={described}
            className="flex flex-wrap gap-2 rounded-2xl border border-dashed bg-muted/20 p-3"
          >
            {items.length > 0 ? (
              items.map((item) => (
                <span
                  key={item}
                  className="rounded-full bg-background px-3 py-1 text-sm text-muted-foreground ring-1 ring-border"
                >
                  {item}
                </span>
              ))
            ) : (
              <span className="text-sm text-muted-foreground">Nothing to show yet.</span>
            )}
          </div>
        </FieldFrame>
      )
    }

    case "media-list":
      return (
        <FieldFrame
          id={id}
          label={field.label}
          help={field.help}
          required={field.required}
          requiredAtPublish={field.requiredAtPublish}
          footerAccessory={<SourceLink href="/media">Manage media</SourceLink>}
        >
          <div
            role="group"
            aria-labelledby={`${id}-label`}
            aria-describedby={described}
            className="flex flex-col items-start gap-3 rounded-2xl border border-dashed bg-muted/20 p-4 text-muted-foreground"
          >
            <div className="flex items-center gap-3">
              <ImageIcon aria-hidden="true" className="size-5 shrink-0" />
              <p className="text-sm text-pretty">
                Image lists are edited on the Media screen. This field shows the current selection
                once the API is connected.
              </p>
            </div>
          </div>
        </FieldFrame>
      )

    case "block-list":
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
            aria-describedby={described}
            className="flex items-center gap-3 rounded-2xl border border-dashed bg-muted/20 p-4 text-muted-foreground"
          >
            <Lock aria-hidden="true" className="size-5 shrink-0" />
            <p className="text-sm text-pretty">
              Block editing arrives with the legal pages screen.
            </p>
          </div>
        </FieldFrame>
      )
  }
}
