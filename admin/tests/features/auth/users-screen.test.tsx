import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const actions = vi.hoisted(() => ({
  inviteUser: vi.fn(),
  loadUser: vi.fn(),
  resendInviteAction: vi.fn(),
  resetUserMfaAction: vi.fn(),
  resetUserPasswordAction: vi.fn(),
  revokeInviteAction: vi.fn(),
  saveUser: vi.fn(),
}))

const SESSION = {
  id: "u1",
  name: "Sandesh Thapa",
  email: "sandesh@leafclutch.co.uk",
  role: "admin" as const,
  initials: "ST",
}

vi.mock("@/lib/actions/users", () => actions)
vi.mock("@/components/providers/session-provider", () => ({
  useSession: () => SESSION,
}))
vi.mock("@/hooks/use-action-toast", () => ({
  useActionToast: () => ({
    track: vi.fn(),
    trackResult: async (promise: Promise<unknown>) => await promise,
  }),
}))

import { UsersScreen } from "@/features/auth/users-screen"
import type { AdminInvite, AdminUser } from "@/lib/api/types"

function user(overrides: Partial<AdminUser> = {}): AdminUser {
  return {
    id: "u1",
    name: "Sandesh Thapa",
    email: "sandesh@leafclutch.co.uk",
    role: "Admin",
    mfa_enrolled_at: "2026-11-01T09:00:00Z",
    last_sign_in_at: "2026-12-03T09:00:00Z",
    last_seen_at: "2026-12-03T09:00:00Z",
    ...overrides,
  } as AdminUser
}

function invite(overrides: Partial<AdminInvite> = {}): AdminInvite {
  return {
    id: "i1",
    name: "Prince Shrestha",
    email: "prince@leafclutch.co.uk",
    role: "Editor",
    expires_at: "2026-12-10T00:00:00Z",
    created_at: "2026-12-03T00:00:00Z",
    invited_by: null,
    ...overrides,
  } as AdminInvite
}

function renders(users: AdminUser[] = [user()], invites: AdminInvite[] = []) {
  return render(<UsersScreen users={users} invites={invites} />)
}

beforeEach(() => {
  vi.clearAllMocks()
  actions.loadUser.mockResolvedValue({ ok: true, data: user() })
  actions.inviteUser.mockResolvedValue({
    ok: true,
    data: invite({ id: "i9", name: "New Person", email: "new@leafclutch.co.uk" }),
  })
})

describe("the staff view", () => {
  it("heads the screen and counts both views", async () => {
    renders([user(), user({ id: "u2", name: "Prince Shrestha", role: "Editor" })], [invite()])

    expect(screen.getByRole("heading", { name: "Users" })).toBeInTheDocument()
    expect(
      screen.getByText("Staff accounts, their access, and pending invitations."),
    ).toBeInTheDocument()
    expect(await screen.findByText("2")).toBeInTheDocument()
  })

  it("shows each person's role, MFA state and marks your own account", () => {
    renders([
      user(),
      user({ id: "u2", name: "Prince Shrestha", role: "Editor", mfa_enrolled_at: null }),
    ])

    expect(screen.getByText("Sandesh Thapa")).toBeInTheDocument()
    expect(screen.getByText("You")).toBeInTheDocument()
    expect(screen.getAllByText("Admin").length).toBeGreaterThan(0)
    expect(screen.getByText("Editor")).toBeInTheDocument()
    expect(screen.getByText("Enrolled")).toBeInTheDocument()
    expect(screen.getByText("Not enrolled")).toBeInTheDocument()
  })

  it("searches on name or email, and clears back to the full list", async () => {
    renders([user(), user({ id: "u2", name: "Prince Shrestha", email: "prince@leafclutch.co.uk" })])

    const search = screen.getByLabelText("Search staff")
    await userEvent.type(search, "nobody")
    expect(screen.getByText("No staff match")).toBeInTheDocument()

    // The clear action only appears once the search has emptied the list.
    await userEvent.click(screen.getByRole("button", { name: /Clear search/ }))
    expect(search).toHaveValue("")
    expect(screen.getByText("sandesh@leafclutch.co.uk")).toBeInTheDocument()
  })

  it("disables a colleague from the row action", async () => {
    actions.saveUser.mockResolvedValue({
      ok: true,
      data: user({
        id: "u2",
        name: "Prince Shrestha",
        role: "Editor",
        disabled_at: "2026-12-09T10:00:00Z",
      }),
    })
    renders([user({ id: "u2", name: "Prince Shrestha", role: "Editor" })])

    await userEvent.click(screen.getByRole("button", { name: "Disable" }))

    await waitFor(() =>
      expect(actions.saveUser).toHaveBeenCalledWith({
        id: "u2",
        patch: { disabled: true },
        path: "/users",
      }),
    )
  })
})

describe("the invites view", () => {
  it("lists pending invitations with their actions", async () => {
    renders([user()], [invite()])

    await userEvent.click(screen.getByRole("tab", { name: /Invites/ }))

    expect(screen.getByText("prince@leafclutch.co.uk")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Resend" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Revoke" })).toBeInTheDocument()
  })

  it("explains an empty inbox and offers to invite someone", async () => {
    renders([user()], [])

    await userEvent.click(screen.getByRole("tab", { name: /Invites/ }))

    expect(screen.getByText("No pending invites")).toBeInTheDocument()

    await userEvent.click(
      within(screen.getByRole("tabpanel")).getByRole("button", { name: /New invite/ }),
    )
    expect(screen.getByText("Invite a colleague")).toBeInTheDocument()
  })
})

describe("inviting a colleague", () => {
  it("sends the invitation and shows it in the list", async () => {
    renders()

    await userEvent.click(screen.getByRole("button", { name: /New invite/ }))

    expect(screen.getByText("Invite a colleague")).toBeInTheDocument()
    expect(
      screen.getByText(
        "They receive a link to set a password. The invitation expires after seven days.",
      ),
    ).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText(/^Name/), "New Person")
    await userEvent.type(screen.getByLabelText(/^Email/), "new@leafclutch.co.uk")
    await userEvent.click(screen.getByRole("button", { name: "Send invite" }))

    await waitFor(() =>
      expect(actions.inviteUser).toHaveBeenCalledWith({
        invite: { name: "New Person", email: "new@leafclutch.co.uk", role: "Editor" },
        path: "/users",
      }),
    )

    await userEvent.click(screen.getByRole("tab", { name: /Invites/ }))
    expect(screen.getByText("New Person")).toBeInTheDocument()
  })
})
