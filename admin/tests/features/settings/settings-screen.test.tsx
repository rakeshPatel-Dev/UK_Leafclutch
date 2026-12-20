import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const actions = vi.hoisted(() => ({
  publishContentRecord: vi.fn(),
  saveContentDraft: vi.fn(),
  submitContentRecord: vi.fn(),
  unpublishContentRecord: vi.fn(),
}))

vi.mock("@/lib/actions/content", () => actions)
vi.mock("@/components/providers/session-provider", () => ({
  useSession: () => ({
    id: "u1",
    name: "Sandesh Thapa",
    email: "s@example.com",
    role: "admin",
    initials: "ST",
  }),
}))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), back: vi.fn() }),
}))
vi.mock("@/hooks/use-action-toast", () => ({
  useActionToast: () => ({
    track: vi.fn(),
    trackResult: async (promise: Promise<unknown>) => await promise,
  }),
}))

import { SettingsScreen } from "@/features/settings/settings-screen"
import { SETTINGS_TABS } from "@/config/settings-fields"
import type { LoadedSingleton } from "@/lib/api/content"

const FIRST = SETTINGS_TABS[0]
const SECOND = SETTINGS_TABS[1]
const FIRST_FIELD = FIRST.groups[0]?.fields[0]

function settings(overrides: Partial<LoadedSingleton> = {}): LoadedSingleton {
  return {
    record: {
      id: "s1",
      slug: "",
      revision: 3,
      draft_state: "draft",
      draft_version_id: "v3",
      published_version_id: null,
      updatedBy: "Sandesh Thapa",
      updatedAt: "3 Dec, 09:30",
    },
    values: { [FIRST_FIELD.name]: "Leafclutch Ltd" },
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  actions.publishContentRecord.mockResolvedValue({
    ok: true,
    data: { ...settings().record, published_version_id: "v3" },
  })
  actions.submitContentRecord.mockResolvedValue({
    ok: true,
    data: { ...settings().record, draft_state: "in_review" },
  })
  actions.unpublishContentRecord.mockResolvedValue({
    ok: true,
    data: { record: settings().record, values: settings().values },
  })
  actions.saveContentDraft.mockResolvedValue({
    ok: true,
    data: { ...settings().record, revision: 4 },
  })
})

describe("site settings", () => {
  it("heads the screen as one settings record and describes the active tab", () => {
    render(<SettingsScreen settings={settings()} />)

    expect(screen.getByRole("heading", { name: "Site settings" })).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: FIRST.title })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByText(FIRST.description)).toBeInTheDocument()
    expect(screen.getByText("Draft")).toBeInTheDocument()
    expect(screen.getByText(/Version 3/)).toBeInTheDocument()
  })

  it("offers a tab for every settings section", () => {
    render(<SettingsScreen settings={settings()} />)

    const tabs = screen.getByRole("tablist", { name: "Site settings" })

    for (const tab of SETTINGS_TABS) {
      expect(screen.getByRole("tab", { name: new RegExp(tab.title) })).toBeInTheDocument()
    }
    expect(tabs).toBeInTheDocument()
  })

  it("shows the active tab's fields", () => {
    render(<SettingsScreen settings={settings()} />)

    expect(screen.getByLabelText(new RegExp(FIRST_FIELD.label))).toBeInTheDocument()
  })

  it("switches panel when another tab is chosen", async () => {
    render(<SettingsScreen settings={settings()} />)

    await userEvent.click(screen.getByRole("tab", { name: new RegExp(SECOND.title) }))

    expect(screen.getByRole("tab", { name: SECOND.title })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByText(SECOND.description)).toBeInTheDocument()
  })

  it("confirms that publishing applies to every settings tab", async () => {
    render(<SettingsScreen settings={settings()} />)

    await userEvent.click(screen.getByRole("button", { name: "Publish site settings" }))
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByText(/This publishes every site settings tab/)).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole("button", { name: "Publish site settings" }))

    await waitFor(() =>
      expect(actions.publishContentRecord).toHaveBeenCalledWith({
        collection: "site-settings",
        id: "s1",
        path: "/settings",
      }),
    )
  })

  it("saves an edit as the settings draft", async () => {
    const field = FIRST_FIELD
    render(<SettingsScreen settings={settings()} />)

    const input = screen.getByLabelText(new RegExp(field.label))
    await userEvent.clear(input)
    await userEvent.type(input, " Holdings")

    // Typing makes the section dirty, so the save action is offered.
    await userEvent.click(screen.getAllByRole("button", { name: "Save changes" })[0])

    await waitFor(() =>
      expect(actions.saveContentDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          collection: "site-settings",
          id: "s1",
          expectedVersionId: "v3",
          path: "/settings",
        }),
      ),
    )
  })
})
