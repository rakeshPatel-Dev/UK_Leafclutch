import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const replace = vi.fn()
const refresh = vi.fn()
const track = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh, push: vi.fn() }),
  usePathname: () => "/",
}))
vi.mock("@/components/providers/session-provider", () => ({
  useSession: () => ({
    id: "u1",
    name: "Sandesh Thapa",
    email: "sandesh@leafclutch.co.uk",
    role: "admin",
    initials: "ST",
  }),
}))
vi.mock("@/hooks/use-action-toast", () => ({ useActionToast: () => ({ track }) }))

import { UserMenu } from "@/components/layout/user-menu"

const fetchMock = vi.fn()

beforeEach(() => {
  replace.mockReset()
  refresh.mockReset()
  track.mockReset()
  fetchMock.mockReset()
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }))
  vi.stubGlobal("fetch", fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("UserMenu", () => {
  it("names the account on the trigger", () => {
    render(<UserMenu />)

    expect(
      screen.getByRole("button", { name: "Account menu for Sandesh Thapa" }),
    ).toBeInTheDocument()
  })

  it("shows the name, email and a sign-out item", async () => {
    render(<UserMenu />)

    await userEvent.click(screen.getByRole("button", { name: "Account menu for Sandesh Thapa" }))

    expect(await screen.findByText("sandesh@leafclutch.co.uk")).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: /Sign out/ })).toBeInTheDocument()
  })

  it("signs out through the BFF and returns to the sign-in page", async () => {
    render(<UserMenu />)

    await userEvent.click(screen.getByRole("button", { name: "Account menu for Sandesh Thapa" }))
    await userEvent.click(await screen.findByRole("menuitem", { name: /Sign out/ }))

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/api/auth/sign-out", { method: "POST" }),
    )
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"))
    expect(refresh).toHaveBeenCalled()
  })
})
