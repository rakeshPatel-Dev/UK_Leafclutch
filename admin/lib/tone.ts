/** Semantic colour roles. One tone per state keeps meaning stable across screens. */
export type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "violet"

/** Tinted surface for an icon chip or an illustration. */
export const toneChip: Record<Tone, string> = {
  neutral: "bg-muted text-foreground/70",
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

/** A soft badge: border, tint and readable text together. */
export const toneSoft: Record<Tone, string> = {
  neutral: "border-border bg-muted/60 text-muted-foreground",
  info: "border-info/20 bg-info/10 text-info",
  success: "border-success/20 bg-success/10 text-success",
  warning: "border-warning/20 bg-warning/10 text-warning",
  danger: "border-destructive/20 bg-destructive/10 text-destructive",
  violet: "border-violet/20 bg-violet/10 text-violet",
}
