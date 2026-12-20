import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { VersionSnapshotDialog } from "@/features/content/version-snapshot"
import type { ContentVersion } from "@/lib/api/types"

const version: ContentVersion = {
  id: "v2",
  version_number: 2,
  created_at: "2026-12-03T09:30:00Z",
  created_by: { id: "u1", name: "Sandesh Thapa" },
  data: { collection: "faqs", question: "How long?", answer: "Six weeks." },
}

describe("VersionSnapshotDialog", () => {
  it("renders a read-only snapshot with back and close actions", async () => {
    const onBack = vi.fn()
    const onClose = vi.fn()

    render(
      <VersionSnapshotDialog
        version={version}
        previous={null}
        loading={false}
        error={null}
        groups={[]}
        idPrefix="test-version"
        onClose={onClose}
        onBack={onBack}
      />,
    )

    expect(screen.getByText("Version 2")).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Back" }))
    expect(onBack).toHaveBeenCalledOnce()

    const closeButtons = screen.getAllByRole("button", { name: "Close" })
    await userEvent.click(closeButtons[closeButtons.length - 1])
    expect(onClose).toHaveBeenCalledOnce()
  })
})
