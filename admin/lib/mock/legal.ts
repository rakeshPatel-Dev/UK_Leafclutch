import type { ContentRecord } from "@/lib/content-state"
import type { FormValues } from "@/lib/types/forms"

/** The four seeded legal pages, shaped like `LegalPageData`. */
export const LEGAL_RECORDS: ContentRecord[] = [
  {
    id: "privacy",
    slug: "privacy",
    draft_state: "draft",
    draft_version_id: "privacy-v4",
    published_version_id: "privacy-v4",
    updatedBy: "Susan",
    updatedAt: "Yesterday",
  },
  {
    id: "cookies",
    slug: "cookies",
    draft_state: "draft",
    draft_version_id: "cookies-v3",
    published_version_id: "cookies-v3",
    updatedBy: "Susan",
    updatedAt: "Last week",
  },
  {
    id: "terms",
    slug: "terms",
    draft_state: "in_review",
    draft_version_id: "terms-v2",
    published_version_id: "terms-v1",
    updatedBy: "Rakesh",
    updatedAt: "5 hours ago",
  },
  {
    id: "accessibility",
    slug: "accessibility",
    draft_state: "draft",
    draft_version_id: null,
    published_version_id: "accessibility-v2",
    updatedBy: "Sandesh",
    updatedAt: "3 days ago",
  },
]

export const LEGAL_VALUES: Record<string, FormValues> = {
  privacy: {
    collection: "legal-pages",
    title: "Privacy notice",
    body: "# Privacy notice\n\nWe collect only the information needed to answer an enquiry and run the site.\n\n## What we collect\n\n- The name, email address and message you send us.\n- Basic technical logs used to keep the site available.\n\n## How long we keep it\n\nEnquiries are kept for 24 months, then deleted.\n\n## Contact\n\nWrite to privacy@leafclutch.co.uk with any question about this notice.",
    effective_on: "2026-11-01",
  },
  cookies: {
    collection: "legal-pages",
    title: "Cookie notice",
    body: "# Cookie notice\n\nThis site uses one essential cookie to keep a signed-in session secure.\n\nWe do not set advertising or analytics cookies. If that changes, this page will list each cookie and its purpose before it is set.",
    effective_on: "2026-10-15",
  },
  terms: {
    collection: "legal-pages",
    title: "Terms of service",
    body: "# Terms of service\n\nThese terms cover the use of this website and the engagement letter that governs paid work.\n\n## Using this site\n\nYou may read and share the content. Do not attempt to disrupt the service or access another person's data.\n\n## Engagements\n\nEach engagement is described in a written statement of work signed by both parties. That document takes precedence over this page.",
    effective_on: "2026-09-01",
  },
  accessibility: {
    collection: "legal-pages",
    title: "Accessibility statement",
    body: "# Accessibility statement\n\nWe build to WCAG 2.2 AA and test with a keyboard and a screen reader before release.\n\n## Known limitations\n\nThe archive search is usable with a keyboard but its result count is not yet announced. We are fixing that in the next release.\n\n## Contact\n\nIf something blocks you, email access@leafclutch.co.uk and we will reply within five working days.",
    effective_on: "2026-11-10",
  },
}
