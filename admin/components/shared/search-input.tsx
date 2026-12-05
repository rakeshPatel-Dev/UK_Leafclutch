import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/** Search field with the leading icon used by every index screen. */
export function SearchInput({
  value,
  onChange,
  label,
  placeholder = label,
  className,
  id,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder?: string
  className?: string
  id?: string
}) {
  return (
    <div className={cn("relative w-full focus-within:z-10", className)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        id={id}
        value={value}
        aria-label={label}
        aria-keyshortcuts="Shift+K"
        data-page-search
        placeholder={placeholder}
        className="pl-10"
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
