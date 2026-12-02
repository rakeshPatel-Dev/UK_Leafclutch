"use client"

import { createContext, useContext, type ReactNode } from "react"

import type { PickerRecords } from "@/lib/types/pickers"

const EMPTY: PickerRecords = {
  service: [],
  project: [],
  proof_figure: [],
  testimonial: [],
  media: [],
}

const PickerRecordsContext = createContext<PickerRecords>(EMPTY)

/** Records the cross-screen pickers point at, loaded once per dashboard render. */
export function PickerRecordsProvider({
  records,
  children,
}: {
  records: PickerRecords
  children: ReactNode
}) {
  return <PickerRecordsContext.Provider value={records}>{children}</PickerRecordsContext.Provider>
}

export function usePickerRecords(): PickerRecords {
  return useContext(PickerRecordsContext)
}
