/**
 * Request and response envelopes for the admin API.
 *
 * Source: docs/ui-field-reference.md §2. Where the reference names a request
 * body without its shape, the type says so in a comment.
 */

import type {
  Approval,
  ApprovalScope,
  AuditRow,
  ContentBodyByKind,
  ContentKind,
  ContentStatus,
  DashboardSummary,
  Enquiry,
  EnquiryStatus,
  EnquirySummary,
  GateIssue,
  ItemChrome,
  ItemSummary,
  LegalPath,
  MediaRow,
  MediaState,
  PublicPage,
  RevalidationRow,
  SectionKey,
  SignInRow,
  StaffAccount,
  StaffRole,
  VersionSummary,
} from "./content"

export type PageEnvelope<T> = {
  items: T[]
  page: number
  per_page: number
  total: number
}

export type ListQuery = {
  page?: number
  per_page?: number
}

export type ContentListQuery = ListQuery & {
  kind?: ContentKind
  status?: ContentStatus
  q?: string
  archived?: boolean
  sort?: string
}

export type MediaListQuery = ListQuery & {
  state?: MediaState
  role?: string
  q?: string
}

export type EnquiryListQuery = ListQuery & {
  status?: EnquiryStatus
  q?: string
  from?: string
  to?: string
}

export type StaffListQuery = ListQuery & {
  role?: StaffRole
  active?: boolean
}

export type AuditListQuery = ListQuery & {
  actor?: string
  action?: string
  entity_kind?: string
  entity_id?: string
  from?: string
  to?: string
}

export type SignInListQuery = ListQuery & {
  staff_id?: string
  outcome?: "success" | "failure"
  from?: string
  to?: string
}

export type RevalidationListQuery = ListQuery & {
  status?: "pending" | "failed" | "dead"
}

export type ApprovalListQuery = ListQuery & {
  state?: string
  subject_kind?: string
}

/* -------------------------------------------------------------------------- */
/* Content                                                                    */
/* -------------------------------------------------------------------------- */

export type CreateContentInput = {
  kind: ContentKind
  path?: LegalPath
  slug?: string
}

export type PatchDraftInput<K extends ContentKind = ContentKind> = {
  body: ContentBodyByKind[K]
}

export type ItemResponse<K extends ContentKind = ContentKind> = {
  item: ItemSummary
  version: VersionSummary
  body: ContentBodyByKind[K]
  children?: unknown[]
  revision: number
  etag: string
}

export type VersionResponse<K extends ContentKind = ContentKind> = {
  version: VersionSummary
  body: ContentBodyByKind[K]
  children?: unknown[]
}

export type PageSectionState = {
  key: SectionKey
  item_id: string
  status: ContentStatus
  pointer: string | null
  revision: number
}

/** Shape inferred from "sections, each status, pointer and revision". */
export type PageRead = {
  item_id: string
  sections: PageSectionState[]
}

/** Shape inferred; the reference names the body keys only. */
export type PagePublishSection = {
  item_id: string
  version_id: string
}

export type PagePublishInput = {
  page_version_id: string
  sections: PagePublishSection[]
}

/** Values inferred from "revalidation state". */
export type RevalidationState = "queued" | "running" | "succeeded" | "failed"

export type PublishResult = {
  revision: number
  warnings: GateIssue[]
  revalidation: RevalidationState
}

export type PagePublishResult = {
  revision: number
  warnings: GateIssue[]
  blockers: GateIssue[]
}

export type ArchiveInput = {
  confirm_title: string
}

export type DeleteInput = {
  confirm_title: string
}

export type ItemStateResponse = {
  item: ItemSummary
  chrome: ItemChrome
}

/* -------------------------------------------------------------------------- */
/* Approvals                                                                  */
/* -------------------------------------------------------------------------- */

export type CreateApprovalInput = {
  approved_by_name: string
  approved_by_email?: string | null
  approved_on: string
  expires_on?: string | null
  scopes: ApprovalScope[]
  evidence_media_id?: string | null
}

export type RevokeApprovalInput = {
  note: string
}

export type ApprovalResponse = {
  approval: Approval
}

/* -------------------------------------------------------------------------- */
/* Media and evidence                                                         */
/* -------------------------------------------------------------------------- */

export type MediaResponse = {
  media: MediaRow
}

export type EvidenceUrlResponse = {
  url: string
}

/* -------------------------------------------------------------------------- */
/* Enquiries                                                                  */
/* -------------------------------------------------------------------------- */

export type EnquiryPatchInput = {
  status: EnquiryStatus
}

export type EnquiryNoteInput = {
  body: string
}

export type EnquiryResponse = {
  enquiry: Enquiry
}

export type EnquiryListResponse = PageEnvelope<EnquirySummary>

/* -------------------------------------------------------------------------- */
/* Staff and auth                                                             */
/* -------------------------------------------------------------------------- */

export type InviteStaffInput = {
  email: string
  display_name: string
  role: StaffRole
}

export type StaffPatchInput = {
  role?: StaffRole
  active?: boolean
  display_name?: string
}

export type SignInInput = {
  email: string
  password: string
}

export type MfaVerifyInput = {
  challenge_id: string
  code: string
}

/** The reference says "session tokens for Next" without naming the keys. */
export type AuthSession = {
  access_token: string
  refresh_token: string
}

export type MeResponse = {
  staff_account: StaffAccount
}

/* -------------------------------------------------------------------------- */
/* Audit, sign-ins and revalidation                                           */
/* -------------------------------------------------------------------------- */

export type AuditListResponse = PageEnvelope<AuditRow>
export type SignInListResponse = PageEnvelope<SignInRow>
export type RevalidationListResponse = PageEnvelope<RevalidationRow>

/* -------------------------------------------------------------------------- */
/* Dashboard and preview                                                      */
/* -------------------------------------------------------------------------- */

export type DashboardResponse = DashboardSummary

/**
 * The public shape with drafts in place of published versions. Staged media
 * arrives as a short-lived signed URL or a staff-only /preview/media path.
 */
export type PreviewPage = PublicPage & {
  preview: true
}

/* -------------------------------------------------------------------------- */
/* Errors                                                                     */
/* -------------------------------------------------------------------------- */

export type ApiError = {
  code: string
  message: string
  blockers?: GateIssue[]
  warnings?: GateIssue[]
}
