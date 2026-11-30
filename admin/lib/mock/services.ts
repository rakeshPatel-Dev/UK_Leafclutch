import type { ContentRecord } from "@/lib/content-state"
import type { FormValues } from "@/lib/types/forms"

/**
 * Sample services and categories shaped like the API.
 *
 * Ids are readable stand-ins for uuids. Values follow `ServiceData` and
 * `ServiceCategoryData` field for field, including the `collection`
 * discriminator, so the transport can replace this module unchanged.
 */
export type { ContentRecord }

export const CATEGORY_RECORDS: ContentRecord[] = [
  {
    id: "cat-product",
    slug: "product",
    draft_state: "draft",
    draft_version_id: "cat-product-v3",
    published_version_id: "cat-product-v3",
    updatedBy: "Susan",
    updatedAt: "Yesterday",
  },
  {
    id: "cat-build",
    slug: "build",
    draft_state: "draft",
    draft_version_id: "cat-build-v2",
    published_version_id: "cat-build-v2",
    updatedBy: "Rakesh",
    updatedAt: "2 days ago",
  },
  {
    id: "cat-run",
    slug: "run",
    draft_state: "in_review",
    draft_version_id: "cat-run-v1",
    published_version_id: null,
    updatedBy: "Susan",
    updatedAt: "5 hours ago",
  },
]

export const SERVICE_RECORDS: ContentRecord[] = [
  {
    id: "svc-product-design",
    slug: "product-design",
    draft_state: "draft",
    draft_version_id: null,
    published_version_id: "svc-product-design-v3",
    updatedBy: "Rakesh",
    updatedAt: "2 hours ago",
  },
  {
    id: "svc-technical-audits",
    slug: "technical-audits",
    draft_state: "in_review",
    draft_version_id: "svc-technical-audits-v2",
    published_version_id: null,
    updatedBy: "Susan",
    updatedAt: "Yesterday",
  },
  {
    id: "svc-web-development",
    slug: "web-development",
    draft_state: "draft",
    draft_version_id: "svc-web-development-v4",
    published_version_id: "svc-web-development-v3",
    updatedBy: "Rakesh",
    updatedAt: "5 hours ago",
  },
  {
    id: "svc-payment-systems",
    slug: "payment-systems",
    draft_state: "draft",
    draft_version_id: null,
    published_version_id: "svc-payment-systems-v2",
    updatedBy: "Sandesh",
    updatedAt: "3 days ago",
  },
  {
    id: "svc-platform-support",
    slug: "platform-support",
    draft_state: "draft",
    draft_version_id: "svc-platform-support-v1",
    published_version_id: null,
    updatedBy: "Susan",
    updatedAt: "2 days ago",
  },
  {
    id: "svc-team-embedding",
    slug: "team-embedding",
    draft_state: "draft",
    draft_version_id: null,
    published_version_id: "svc-team-embedding-v1",
    updatedBy: "Sandesh",
    updatedAt: "Last week",
  },
]

export const CATEGORY_VALUES: Record<string, FormValues> = {
  "cat-product": {
    collection: "service-categories",
    name: "Product",
    description: "Discovery, design and the technical direction that follows it.",
  },
  "cat-build": {
    collection: "service-categories",
    name: "Build",
    description: "Delivery teams that ship and hand over working software.",
  },
  "cat-run": {
    collection: "service-categories",
    name: "Run",
    description: "Support, maintenance and embedding with your own team.",
  },
}

export const SERVICE_VALUES: Record<string, FormValues> = {
  "svc-product-design": {
    collection: "services",
    category_id: "cat-product",
    title: "Product design",
    short_description: "Interfaces that make complex work feel simple.",
    long_description:
      "We research how the work happens today, map the flows that matter and design an interface your team can build without guessing.",
    icon_media_id: null,
  },
  "svc-technical-audits": {
    collection: "services",
    category_id: "cat-product",
    title: "Technical audits",
    short_description: "A clear read on the code you already run.",
    long_description:
      "A short engagement that reviews architecture, delivery practice and risk, then hands you a prioritised plan rather than a score.",
    icon_media_id: null,
  },
  "svc-web-development": {
    collection: "services",
    category_id: "cat-build",
    title: "Web development",
    short_description: "Fast, accessible sites built to be maintained.",
    long_description:
      "Design systems, content models and front-end builds that stay quick under real content and real traffic.",
    icon_media_id: null,
  },
  "svc-payment-systems": {
    collection: "services",
    category_id: "cat-build",
    title: "Payment systems",
    short_description: "Billing flows that reconcile the first time.",
    long_description:
      "Plans, invoicing, tax and reconciliation built on the provider your finance team already trusts.",
    icon_media_id: null,
  },
  "svc-platform-support": {
    collection: "services",
    category_id: "cat-run",
    title: "Platform support",
    short_description: "A named team on call for the systems you depend on.",
    long_description:
      "Monitoring, upgrades and fixes under an agreed response time, with a written record of every change.",
    icon_media_id: null,
  },
  "svc-team-embedding": {
    collection: "services",
    category_id: "cat-run",
    title: "Team embedding",
    short_description: "Our engineers working inside your team.",
    long_description:
      "We join your rituals and your repository, share the load and leave the documentation behind when the engagement ends.",
    icon_media_id: null,
  },
}
