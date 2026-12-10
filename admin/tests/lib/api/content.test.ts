import { beforeEach, describe, expect, it, vi } from "vitest"

import { authedRequest, listAllPages } from "@/lib/api/server"
import {
  contentValues,
  loadCollection,
  loadSections,
  loadSingleton,
  saveDraft,
  toRecord,
} from "@/lib/api/content"
import type { ContentItemDetail } from "@/lib/api/types"

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }))

vi.mock("@/lib/api/server", () => ({
  authedRequest: vi.fn(),
  listAllPages: vi.fn(),
}))

function detail(overrides: Partial<ContentItemDetail> = {}): ContentItemDetail {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    collection: "projects",
    slug: "leaf-refit",
    draft_state: "draft",
    draft_version_id: "v2",
    published_version_id: "v1",
    updated_at: "2026-12-03T09:30:00Z",
    updated_by: { id: "u1", name: "Sandesh Thapa" },
    ...overrides,
  } as ContentItemDetail
}

beforeEach(() => {
  vi.mocked(authedRequest).mockReset()
  vi.mocked(listAllPages).mockReset()
})

describe("toRecord", () => {
  it("maps the summary fields and falls back to the published revision", () => {
    const record = toRecord(detail({ draft: undefined, published: { version_number: 4 } as never }))

    expect(record).toMatchObject({
      id: "11111111-1111-4111-8111-111111111111",
      slug: "leaf-refit",
      revision: 4,
      draft_state: "draft",
      draft_version_id: "v2",
      published_version_id: "v1",
      updatedBy: "Sandesh Thapa",
    })
  })

  it("prefers the draft revision, and defaults to zero with no versions", () => {
    expect(toRecord(detail({ draft: { version_number: 9 } as never })).revision).toBe(9)
    expect(toRecord(detail()).revision).toBe(0)
  })

  it("uses empty and safe defaults for missing optional fields", () => {
    const record = toRecord(
      detail({ slug: null, draft_version_id: null, updated_by: null, kind: "figure" }),
    )

    expect(record.slug).toBe("")
    expect(record.draft_version_id).toBeNull()
    expect(record.updatedBy).toBe("Unknown")
    expect(record.kind).toBe("figure")
  })

  it("formats the updated timestamp for record metadata", () => {
    expect(toRecord(detail({ updated_at: "2026-12-03T09:30:00Z" })).updatedAt).toBe("3 Dec, 09:30")
  })
})

describe("contentValues", () => {
  it("prefers the draft payload", () => {
    expect(
      contentValues(
        detail({
          draft: { data: { title: "Draft" } } as never,
          published: { data: { title: "Live" } } as never,
        }),
      ),
    ).toEqual({ title: "Draft" })
  })

  it("falls back to the published payload, then to an empty object", () => {
    expect(contentValues(detail({ published: { data: { title: "Live" } } as never }))).toEqual({
      title: "Live",
    })
    expect(contentValues(detail())).toEqual({})
  })
})

describe("loadCollection", () => {
  it("reads a detail for every summary and hydrates the values by id", async () => {
    vi.mocked(listAllPages).mockResolvedValue([{ id: "a" }, { id: "b" }] as never)
    vi.mocked(authedRequest).mockImplementation(async (path: string) =>
      path.endsWith("/a")
        ? detail({ id: "a", draft: { data: { title: "A" } } as never })
        : detail({ id: "b", published: { data: { title: "B" } } as never }),
    )

    const loaded = await loadCollection("projects")

    expect(loaded.records.map((record) => record.id)).toEqual(["a", "b"])
    expect(loaded.values).toEqual({ a: { title: "A" }, b: { title: "B" } })
  })
})

describe("loadSingleton", () => {
  it("returns the one record with its values", async () => {
    vi.mocked(listAllPages).mockResolvedValue([{ id: "s1" }] as never)
    vi.mocked(authedRequest).mockResolvedValue(
      detail({ id: "s1", draft: { data: { suspended: false } } as never }),
    )

    await expect(loadSingleton("site-settings")).resolves.toMatchObject({
      record: { id: "s1" },
      values: { suspended: false },
    })
  })

  it("fails clearly when the singleton has not been seeded", async () => {
    vi.mocked(listAllPages).mockResolvedValue([] as never)

    await expect(loadSingleton("site-settings")).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    })
    expect(authedRequest).not.toHaveBeenCalled()
  })
})

describe("loadSections", () => {
  it("keys each section by the editor's route key and looks it up by the wire key", async () => {
    vi.mocked(listAllPages).mockResolvedValue([{ id: "s1" }, { id: "s2" }] as never)
    vi.mocked(authedRequest).mockImplementation(async (path: string) => {
      const id = path.endsWith("/s1") ? "s1" : "s2"
      const wireKey = id === "s1" ? "proof_figures" : "hero"

      return detail({
        id,
        draft: {
          version_number: 3,
          data: { payload: { section_key: wireKey, heading: wireKey } },
        } as never,
      })
    })

    const sections = (await loadSections()) as Record<
      string,
      { values: Record<string, unknown>; meta: { status: string; revision: number } }
    >

    expect(Object.keys(sections).sort()).toEqual(["hero", "proof"])
    expect(sections.proof.values).toMatchObject({ heading: "proof_figures" })
    expect(sections.hero.meta).toMatchObject({ status: "unpublished_changes", revision: 3 })
  })

  it("omits a section the editor does not know", async () => {
    vi.mocked(listAllPages).mockResolvedValue([{ id: "s1" }, { id: "s2" }] as never)
    vi.mocked(authedRequest)
      .mockResolvedValueOnce(
        detail({ id: "s1", draft: { data: { payload: { section_key: "mystery" } } } as never }),
      )
      .mockResolvedValueOnce(detail({ id: "s2", draft: { data: { payload: {} } } as never }))

    await expect(loadSections()).resolves.toEqual({})
  })
})

describe("saveDraft", () => {
  it("sends the version pointer and blanks unset optional strings", async () => {
    vi.mocked(authedRequest).mockResolvedValue({} as never)

    await saveDraft(
      "projects",
      "p1",
      { title: "Leaf", summary: "   ", seo: { description: "" } },
      "v1",
    )

    expect(authedRequest).toHaveBeenCalledWith("/admin/content/projects/p1/draft", {
      method: "PUT",
      body: {
        data: { title: "Leaf", summary: null, seo: { description: null } },
        expected_version_id: "v1",
      },
    })
  })
})
