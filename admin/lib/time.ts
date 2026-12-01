/** Half-hour slots for the working-hours and enquiry time pickers. */
export const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
  const value = `${String(Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`
  return { value, label: value }
})

/** Slots plus any off-grid value already stored, so the trigger can show it. */
export function timeOptions(current: string): { value: string; label: string }[] {
  if (!current || TIME_OPTIONS.some((option) => option.value === current)) return TIME_OPTIONS

  return [...TIME_OPTIONS, { value: current, label: current }]
}
