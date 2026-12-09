import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const actions = vi.hoisted(() => ({ resendInviteAction: vi.fn() }))

vi.mock("@/lib/actions/users", () => actions)
vi.mock("@/hooks/use-action-toast", () => ({
  useActionToast: () => ({
    track: vi.fn(),
    trackResult: async (promise: Promise<unknown>) => await promise,
  }),
}))
vi.mock("@/hooks/use-reduced-motion", () => ({ useReducedMotion: () => true }))

import { ActivitySummary } from "@/features/dashboard/activity-summary"
import { EnquirySummary } from "@/features/dashboard/enquiry-summary"
import { SectionSummary } from "@/features/dashboard/section-summary"
import { StaffSummary } from "@/features/dashboard/staff-summary"

beforeEach(() => {
  vi.clearAllMocks()
  actions.resendInviteAction.mockResolvedValue({ ok: true, data: undefined })
})

describe("EnquirySummary", () => {
  const enquiries = { new: 3, inProgress: 2, closed: 5, total: 10, oldestUnansweredDays: 4 }

  it("names the region and draws one meter per status", () => {
    render(<EnquirySummary enquiries={enquiries} />)

    expect(screen.getByRole("region", { name: "Enquiries: 10 total" })).toBeInTheDocument()
    for (const label of ["New", "In progress", "Closed"]) {
      expect(screen.getByRole("meter", { name: label })).toBeInTheDocument()
    }
  })

  it("names the status split for a screen reader", () => {
    render(<EnquirySummary enquiries={enquiries} />)

    expect(screen.getByRole("img", { name: "New 3, In progress 2, Closed 5" })).toBeInTheDocument()
  })

  it("counts the oldest unanswered wait in days, singular and plural", () => {
    const { rerender } = render(<EnquirySummary enquiries={enquiries} />)
    expect(screen.getByText("Oldest unanswered: 4 days.")).toBeInTheDocument()

    rerender(<EnquirySummary enquiries={{ ...enquiries, oldestUnansweredDays: 1 }} />)
    expect(screen.getByText("Oldest unanswered: 1 day.")).toBeInTheDocument()
  })

  it("says nothing is waiting when every enquiry has been answered", () => {
    render(<EnquirySummary enquiries={{ ...enquiries, oldestUnansweredDays: null }} />)

    expect(screen.getByText("Nothing waiting for a first reply.")).toBeInTheDocument()
  })

  it("links through to the inbox", () => {
    render(<EnquirySummary enquiries={enquiries} />)

    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute("href", "/enquiries")
  })
})

describe("SectionSummary", () => {
  const sections = [
    { id: "services", label: "Services", href: "/services", total: 6, toReview: 2 },
    { id: "projects", label: "Projects", href: "/projects", total: 4, toReview: 0 },
  ]

  it("lists every section with its total and the count to review", () => {
    render(<SectionSummary sections={sections} />)

    expect(screen.getByRole("region", { name: "Content by section" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Services/ })).toHaveAttribute("href", "/services")
    expect(screen.getByText("2 to review")).toBeInTheDocument()
    expect(screen.queryByText("0 to review")).not.toBeInTheDocument()
  })
})

describe("ActivitySummary", () => {
  const activity = {
    publishes: 3,
    edits: 5,
    contributors: 2,
    lastChange: "2026-12-03T09:00:00Z",
    weeks: [
      { label: "1 Dec", publishes: 2, edits: 1 },
      { label: "8 Dec", publishes: 1, edits: 4 },
    ],
  }

  it("adds up the changes across the weeks", () => {
    render(<ActivitySummary activity={activity} />)

    expect(screen.getByText("8")).toBeInTheDocument()
    expect(screen.getByText(/changes in six weeks/)).toBeInTheDocument()
  })

  it("describes each week and links to the audit log", () => {
    render(<ActivitySummary activity={activity} />)

    const chart = screen.getByRole("list", { name: "Weekly publishes and edits" })
    expect(chart).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Audit" })).toHaveAttribute("href", "/audit")
  })

  it("uses the singular for a single change", () => {
    render(
      <ActivitySummary
        activity={{ ...activity, weeks: [{ label: "1 Dec", publishes: 1, edits: 0 }] }}
      />,
    )

    expect(screen.getByText(/change in six weeks/)).toBeInTheDocument()
  })
})

describe("StaffSummary", () => {
  const staff = {
    active: 5,
    mfaEnrolled: 4,
    invites: [
      {
        id: "i1",
        name: "Prince Shrestha",
        email: "prince@leafclutch.co.uk",
        role: "Editor",
        expires: "10 Dec",
      },
    ],
  }

  it("shows the two-step coverage and the pending invite", () => {
    render(<StaffSummary staff={staff} />)

    expect(screen.getByRole("region", { name: "Staff: 5 active" })).toBeInTheDocument()
    expect(screen.getByText("80%")).toBeInTheDocument()
    expect(screen.getByText("4")).toBeInTheDocument()
    expect(screen.getByText("/ 5")).toBeInTheDocument()
    expect(screen.getByText("prince@leafclutch.co.uk")).toBeInTheDocument()
    expect(screen.getByText("Editor · expires 10 Dec")).toBeInTheDocument()
  })

  it("resends an invitation", async () => {
    render(<StaffSummary staff={staff} />)

    await userEvent.click(screen.getByRole("button", { name: "Resend" }))

    await waitFor(() =>
      expect(actions.resendInviteAction).toHaveBeenCalledWith({ id: "i1", path: "/" }),
    )
  })

  it("says when there is no one left to invite", () => {
    render(<StaffSummary staff={{ ...staff, invites: [] }} />)

    expect(screen.getByText("No pending invites.")).toBeInTheDocument()
  })

  it("reports zero coverage for an empty team without dividing by zero", () => {
    render(<StaffSummary staff={{ active: 0, mfaEnrolled: 0, invites: [] }} />)

    expect(screen.getByText("0%")).toBeInTheDocument()
  })
})
