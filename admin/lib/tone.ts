/** Semantic colour roles. One tone per state keeps meaning stable across screens. */
export type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "violet"

/** Tinted surface for an icon chip or an illustration. */
export const toneChip: Record<Tone, string> = {
  neutral: "bg-primary/10 text-primary",
  info: "bg-info/10 text-info",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
  violet: "bg-violet/10 text-violet",
}

/** The tone as text only, for figures and inline status. */
export const toneText: Record<Tone, string> = {
  neutral: "text-foreground",
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  danger: "text-destructive",
  violet: "text-violet",
}

/** A soft top wash for record cards, tinted by the record's state. */
export const toneWash: Record<Tone, string> = {
  neutral: "from-muted/70 via-muted/20",
  info: "from-info/15 via-info/5",
  success: "from-success/15 via-success/5",
  warning: "from-warning/15 via-warning/5",
  danger: "from-destructive/15 via-destructive/5",
  violet: "from-violet/15 via-violet/5",
}

/** A soft badge: border, tint and readable text together. */
export const toneSoft: Record<Tone, string> = {
  neutral: "border-border bg-muted/60 text-muted-foreground",
  info: "border-info/20 bg-info/10 text-info",
  success: "border-success/20 bg-success/10 text-success",
  warning: "border-warning/20 bg-warning/10 text-warning",
  danger: "border-destructive/20 bg-destructive/10 text-destructive",
  violet: "border-violet/20 bg-violet/10 text-violet",
}
