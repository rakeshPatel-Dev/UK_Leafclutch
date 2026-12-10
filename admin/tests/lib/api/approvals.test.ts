import { beforeEach, describe, expect, it, vi } from "vitest"

import { authedRequest, listAllPages } from "@/lib/api/server"
import {
  createApproval,
  listApprovals,
  loadApprovalTargets,
  revokeApproval,
} from "@/lib/api/approvals"
import type { ContentItemDetail, ContentItemSummary } from "@/lib/api/types"

vi.mock("@/lib/api/server", () => ({
  authedRequest: vi.fn(),
  listAllPages: vi.fn(),
}))

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }))

function summary(overrides: Partial<ContentItemSummary>): ContentItemSummary {
  return {
    id: "p1",
    collection: "projects",
    draft_state: "draft",
    draft_version_id: "v2",
    published_version_id: "v1",
    updated_at: "2026-12-03T09:30:00Z",
    ...overrides,
  } as ContentItemSummary
}

function detail(overrides: Partial<ContentItemDetail>): ContentItemDetail {
  return {
    ...summary({}),
    draft: { version_number: 2, data: {} } as never,
    ...overrides,
  } as ContentItemDetail
}

/** Route detail reads by the id in the path. */
function respondWith(details: Record<string, ContentItemDetail>) {
  vi.mocked(authedRequest).mockImplementation(async (path: string) => {
    const id = path.split("/").pop() as string

    return details[id] as never
  })
}

beforeEach(() => {
  vi.mocked(authedRequest).mockReset()
  vi.mocked(listAllPages).mockReset()
  vi.mocked(listAllPages).mockResolvedValue([] as never)
})

describe("approval writes", () => {
  it("lists approvals, filtered only when a status is given", async () => {
    await listApprovals("active")
    await listApprovals()

    expect(listAllPages).toHaveBeenNthCalledWith(1, "/admin/approvals", { status: "active" })
    expect(listAllPages).toHaveBeenNthCalledWith(2, "/admin/approvals", {})
  })

  it("creates and revokes an approval", async () => {
    vi.mocked(authedRequest).mockResolvedValue({} as never)

    await createApproval({ project_version_id: "v2", approved_by: "Client" } as never)
    await revokeApproval("a1")

    expect(authedRequest).toHaveBeenNthCalledWith(1, "/admin/approvals", {
      method: "POST",
      body: { project_version_id: "v2", approved_by: "Client" },
    })
    expect(authedRequest).toHaveBeenNthCalledWith(2, "/admin/approvals/a1/revoke", {
      method: "POST",
      body: {},
    })
  })
})

describe("loadApprovalTargets", () => {
  it("keeps only records with a draft version and lists both version ids", async () => {
    vi.mocked(listAllPages).mockImplementation(async (path: string) =>
      path === "/admin/content/projects"
        ? ([
            summary({ id: "p1", draft_version_id: "v2", published_version_id: "v1" }),
            summary({ id: "p2", draft_version_id: null }),
          ] as never)
        : ([] as never),
    )
    respondWith({ p1: detail({ id: "p1", draft: { data: { title: "Roof refit" } } as never }) })

    const targets = await loadApprovalTargets()

    expect(targets).toHaveLength(1)
    expect(targets[0]).toMatchObject({
      id: "p1",
      collection: "projects",
      title: "Roof refit",
      versionId: "v2",
      versionIds: ["v2", "v1"],
    })
  })

  it("falls back to a readable title for a project with no name", async () => {
    vi.mocked(listAllPages).mockImplementation(async (path: string) =>
      path === "/admin/content/projects" ? ([summary({ id: "p1" })] as never) : ([] as never),
    )
    respondWith({ p1: detail({ id: "p1", draft: { data: {} } as never }) })

    await expect(loadApprovalTargets()).resolves.toMatchObject([
      { title: "Untitled project", meta: "" },
    ])
  })

  it("titles each proof item by its kind", async () => {
    vi.mocked(listAllPages).mockImplementation(async (path: string) =>
      path === "/admin/content/proof-items"
        ? ([
            summary({ id: "f1", collection: "proof-items" }),
            summary({ id: "t1", collection: "proof-items" }),
            summary({ id: "l1", collection: "proof-items" }),
            summary({ id: "x1", collection: "proof-items" }),
          ] as never)
        : ([] as never),
    )
    respondWith({
      f1: detail({
        id: "f1",
        draft: { data: { payload: { kind: "figure", label: "2.4 MW" } } } as never,
      }),
      t1: detail({
        id: "t1",
        draft: { data: { payload: { kind: "testimonial", attribution_name: "Sandesh" } } } as never,
      }),
      l1: detail({
        id: "l1",
        draft: {
          data: { payload: { kind: "logo", organisation_name: "Leafclutch" } },
        } as never,
      }),
      x1: detail({ id: "x1", draft: { data: { payload: { kind: "other" } } } as never }),
    })

    const targets = await loadApprovalTargets()

    expect(targets.map((target) => target.title)).toEqual([
      "2.4 MW",
      "Sandesh",
      "Leafclutch",
      "Untitled proof item",
    ])
  })

  it("trims a long project context in the metadata line", async () => {
    const context = "a".repeat(70)
    vi.mocked(listAllPages).mockImplementation(async (path: string) =>
      path === "/admin/content/proof-items" ? ([summary({ id: "f1" })] as never) : ([] as never),
    )
    respondWith({
      f1: detail({
        id: "f1",
        draft: {
          data: { payload: { kind: "figure", label: "Figure", context } },
        } as never,
      }),
    })

    const targets = await loadApprovalTargets()

    expect(targets[0].meta).toHaveLength(60)
    expect(targets[0].meta.endsWith("…")).toBe(true)
  })
})
