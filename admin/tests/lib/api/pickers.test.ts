import { beforeEach, describe, expect, it, vi } from "vitest"

import { authedRequest, listAllPages } from "@/lib/api/server"
import { loadPickerRecords } from "@/lib/api/pickers"
import type { ContentItemDetail, ContentItemSummary, Media } from "@/lib/api/types"

vi.mock("@/lib/api/server", () => ({
  authedRequest: vi.fn(),
  listAllPages: vi.fn(),
}))

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }))

function summary(id: string, collection: ContentItemSummary["collection"]): ContentItemSummary {
  return {
    id,
    collection,
    draft_state: "draft",
    updated_at: "2026-12-03T09:30:00Z",
  } as ContentItemSummary
}

function detail(id: string, data: Record<string, unknown>): ContentItemDetail {
  return { ...summary(id, "projects"), draft: { data } as never } as ContentItemDetail
}

function media(overrides: Partial<Media>): Media {
  return {
    id: "m1",
    original_filename: "cat.png",
    mime_type: "image/png",
    visibility: "public",
    deleted_at: null,
    width: 800,
    height: 600,
    ...overrides,
  } as Media
}

const COLLECTION_IDS: Record<string, string[]> = {
  "/admin/content/services": ["s1", "s2"],
  "/admin/content/service-categories": ["c1"],
  "/admin/content/projects": ["p1"],
  "/admin/content/proof-items": ["f1", "t1", "l1"],
  "/admin/media": ["m1"],
}

beforeEach(() => {
  vi.mocked(listAllPages).mockReset()
  vi.mocked(listAllPages).mockImplementation(
    async (path: string) =>
      (path === "/admin/media"
        ? [media({})]
        : (COLLECTION_IDS[path] ?? []).map((id) => summary(id, "projects"))) as never,
  )

  const details: Record<string, ContentItemDetail> = {
    s1: detail("s1", {
      title: "Roofing",
      short_description: "Tiles and slates",
      category_id: "c1",
    }),
    s2: detail("s2", { title: "Solar" }),
    c1: detail("c1", { name: "Exterior" }),
    p1: detail("p1", { title: "Leaf refit", client_need: "Cheaper heat" }),
    f1: detail("f1", { payload: { kind: "figure", label: "2.4 MW", value: "Installed" } }),
    t1: detail("t1", {
      payload: { kind: "testimonial", attribution_name: "Sandesh", quote: "Brilliant" },
    }),
    l1: detail("l1", { payload: { kind: "logo", organisation_name: "Leafclutch" } }),
  }

  vi.mocked(authedRequest).mockReset()
  vi.mocked(authedRequest).mockImplementation(async (path: string) => {
    const id = path.split("/").pop() as string

    return details[id] as never
  })
})

describe("loadPickerRecords", () => {
  it("groups a service by its category name, or Uncategorised", async () => {
    const records = await loadPickerRecords()

    expect(records.service).toEqual([
      { id: "s1", title: "Roofing", meta: "Tiles and slates", group: "Exterior" },
      { id: "s2", title: "Solar", meta: "", group: "Uncategorised" },
    ])
  })

  it("titles projects and trims the client need", async () => {
    const records = await loadPickerRecords()

    expect(records.project).toEqual([
      { id: "p1", title: "Leaf refit", meta: "Cheaper heat", group: "Projects" },
    ])
  })

  it("splits proof items into figures and testimonials, ignoring other kinds", async () => {
    const records = await loadPickerRecords()

    expect(records.proof_figure).toEqual([
      { id: "f1", title: "2.4 MW", meta: "Installed", group: "Proof figures" },
    ])
    expect(records.testimonial).toEqual([
      { id: "t1", title: "Sandesh", meta: "Brilliant", group: "Testimonials" },
    ])
  })

  it("offers only live public media, labelled by type and size", async () => {
    vi.mocked(listAllPages).mockImplementation(async (path: string) =>
      path === "/admin/media"
        ? ([
            media({ id: "m1", original_filename: "cat.png", mime_type: "image/png" }),
            media({
              id: "m2",
              original_filename: "deed.pdf",
              mime_type: "application/pdf",
              visibility: "private",
            }),
            media({ id: "m3", original_filename: "gone.png", deleted_at: "2026-12-01T00:00:00Z" }),
            media({
              id: "m4",
              original_filename: "scan.jpg",
              mime_type: "image/jpeg",
              width: null,
              height: null,
            }),
          ] as never)
        : ((COLLECTION_IDS[path] ?? []).map((id) => summary(id, "projects")) as never),
    )

    const records = await loadPickerRecords()

    expect(records.media).toEqual([
      { id: "m1", title: "cat.png", meta: "PNG · 800 × 600", group: "PNG" },
      { id: "m4", title: "scan.jpg", meta: "JPEG · —", group: "JPEG" },
    ])
  })
})
