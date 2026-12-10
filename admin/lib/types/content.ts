/**
 * Domain types for the Leafclutch UK admin.
 *
 * Names follow the API wire format (snake_case) so a typed body can be sent
 * without a mapping layer. Public response shapes are nested differently from
 * the admin bodies, so both are modelled where they differ.
 *
 * Source: Backend/docs/openapi.yaml (admin bodies) and Backend/docs/api.md.
 */

export const CONTENT_STATUSES = [
  "draft",
  "in_review",
  "published",
  "unpublished",
  "archived",
] as const

export type ContentStatus = (typeof CONTENT_STATUSES)[number]

export const CONTENT_KINDS = [
  "landing_page",
  "section",
  "legal_page",
  "service_group",
  "service",
  "project",
  "proof_figure",
  "testimonial",
  "client_logo",
  "settings",
] as const

export type ContentKind = (typeof CONTENT_KINDS)[number]

export const SECTION_KEYS = [
  "hero",
  "proof",
  "services",
  "not-sure",
  "work",
  "process",
  "about",
  "testimonials",
  "faqs",
  "contact",
] as const

export type SectionKey = (typeof SECTION_KEYS)[number]

export type SectionTypeByKey = {
  hero: "hero"
  proof: "proof_figures"
  services: "services"
  "not-sure": "not_sure"
  work: "featured_work"
  process: "how_we_work"
  about: "about"
  testimonials: "testimonials"
  faqs: "faqs"
  contact: "contact"
}

export type SectionType = SectionTypeByKey[SectionKey]

export const LEGAL_PATHS = ["/privacy", "/cookies", "/terms", "/accessibility"] as const

export type LegalPath = (typeof LEGAL_PATHS)[number]

export const MEDIA_STATES = ["staged", "public", "unused", "deleted"] as const

export type MediaState = (typeof MEDIA_STATES)[number]

export const MEDIA_ROLES = [
  "project_image",
  "about_image",
  "og_image",
  "client_logo",
  "site_logo",
] as const

export type MediaRole = (typeof MEDIA_ROLES)[number]

export const ENQUIRY_STATUSES = ["new", "in_progress", "closed"] as const

export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number]

export const STAFF_ROLES = ["admin", "editor"] as const

export type StaffRole = (typeof STAFF_ROLES)[number]

export const APPROVAL_SUBJECT_KINDS = [
  "project",
  "proof_figure",
  "testimonial",
  "client_logo",
] as const

export type ApprovalSubjectKind = (typeof APPROVAL_SUBJECT_KINDS)[number]

export const APPROVAL_SCOPES = [
  "client_name",
  "result",
  "mark",
  "screenshots",
  "figure",
  "quote",
] as const

export type ApprovalScope = (typeof APPROVAL_SCOPES)[number]

/**
 * Provisional values inferred from the screen badges in ADMIN.md. The
 * reference names no response key; OpenAPI is expected to define it.
 */
export const APPROVAL_STATES = [
  "live",
  "awaiting_approval",
  "approval_missing",
  "expired",
  "revoked",
] as const

export type ApprovalState = (typeof APPROVAL_STATES)[number]

export type BlockKind = "h2" | "p" | "ul" | "table"

export type MfaStatus = "enrolled" | "none"

export type SignInOutcome = "success" | "failure"

export type RevalidationStatus = "pending" | "failed" | "dead"

/** A public image: the wire never exposes the provider host. */
export type PublicImage = {
  url: string
  alt: string
  width: number
  height: number
}

export type MediaReference = {
  kind: string
  id: string
  label?: string
}

export type MediaRow = {
  id: string
  url: string
  /** Required for every site image; evidence has no alt requirement. */
  alt: string | null
  width: number
  height: number
  type: string
  size_bytes: number
  state: MediaState
  /** Inferred from version_media.role; ADMIN names it as a filter only. */
  role?: MediaRole | null
  /** A count in the list, references in the detail. */
  usage?: number | MediaReference[]
  uploaded_by?: string
  uploaded_at: string
  deleted_at?: string | null
}

export type ContentSeo = {
  seo_title: string
  seo_description: string
  seo_noindex: boolean
  og_image_id: string | null
}

export type LegalBlock =
  | { kind: "h2"; text: string }
  | { kind: "p"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "table"; columns: string[]; rows: string[][] }

export type SectionParagraph = { text: string }

export type ProcessStage = { title: string; body: string }

export type ProcessAssurance = { title: string; body: string }

export type ContactNextStep = { title: string; body: string }

export type FaqItem = {
  question: string
  answer: string
  status: "published" | "draft"
}

export type SectionItemKind = Extract<
  ContentKind,
  "proof_figure" | "service" | "project" | "testimonial"
>

export type SectionItemRef = {
  item_id: string
  item_kind: SectionItemKind
  sort_order: number
}

/* -------------------------------------------------------------------------- */
/* Admin typed bodies, by kind                                                */
/* -------------------------------------------------------------------------- */

export type HeroBody = {
  eyebrow: string | null
  heading: string
  body: string | null
  primary_label: string
  primary_href: string
  secondary_label: string
  secondary_href: string
}

export type ProofBody = {
  items: SectionItemRef[]
}

export type ServicesBody = {
  heading: string
  intro: string | null
  nav_label: string
  items: SectionItemRef[]
}

export type NotSureBody = {
  heading: string
  body: string | null
  cta_label: string
  cta_href: string
}

export type WorkBody = {
  heading: string
  intro: string | null
  nav_label: string
  items: SectionItemRef[]
}

export type ProcessBody = {
  heading: string
  intro: string | null
  nav_label: string
  stages: ProcessStage[]
  assurances: ProcessAssurance[]
}

export type AboutBody = {
  heading: string
  nav_label: string
  paragraphs: SectionParagraph[]
  image_id: string | null
}

export type TestimonialsBody = {
  heading: string
  items: SectionItemRef[]
}

export type FaqsBody = {
  heading: string
  faqs: FaqItem[]
}

export type ContactBody = {
  heading: string
  body: string | null
  nav_label: string
  next_steps: ContactNextStep[]
  privacy_text: string
  privacy_link_label: string
}

export type SectionBodyByKey = {
  hero: HeroBody
  proof: ProofBody
  services: ServicesBody
  "not-sure": NotSureBody
  work: WorkBody
  process: ProcessBody
  about: AboutBody
  testimonials: TestimonialsBody
  faqs: FaqsBody
  contact: ContactBody
}

export type SectionBody = SectionBodyByKey[SectionKey]

/** Landing page, section and legal page share the common content_seo block. */
export type SectionVersionBody<K extends SectionKey = SectionKey> = SectionBodyByKey[K] & ContentSeo

export type LandingPageBody = ContentSeo

export type LegalPageBody = ContentSeo & {
  path: LegalPath
  label: string
  title: string
  effective_on: string | null
  blocks: LegalBlock[]
}

export type ServiceGroupBody = {
  title: string
}

export type ServiceBody = {
  group_item_id: string
  title: string
  summary: string
  sort_order: number
}

export type ProjectImage = {
  media_id: string
  sort_order: number
}

export type ProjectBody = {
  title: string
  client: string | null
  client_need: string
  built: string
  result: string | null
  sort_order: number
  technologies: string[]
  images: ProjectImage[]
}

export type ProofFigureBody = {
  label: string
  value: string
  prefix: string | null
  suffix: string | null
}

export type TestimonialBody = {
  quote: string
  name: string | null
  role: string | null
  company: string | null
}

export type ClientLogoBody = {
  client_name: string | null
  image_id: string | null
}

export type SettingsLocation = {
  name: string
  address: string[]
  country: string
  phone: string | null
  phone_hours: string | null
}

export type FooterLink = {
  label: string
  href: string
}

export type CompanyDetails = {
  legal_name: string
  trading_name: string | null
  country: string
  address: string[]
  uk_establishment: boolean
  home_registry: string | null
  registration_number: string | null
  head_office_location: string | null
  legal_form: string | null
  limited_liability: string | null
  insolvency_information: string | null
  vat_number: string | null
}

/** The admin settings body is flat; the public response nests the same data. */
export type SettingsBody = CompanyDetails & {
  site_logo_id: string | null
  nepal_site_url: string | null
  contact_email: string
  contact_phone: string | null
  contact_phone_hours: string | null
  hours_summary: string | null
  hours_timezone: string
  locations: SettingsLocation[]
  footer_note: string | null
  footer_links: FooterLink[]
  seo_title_suffix: string | null
  seo_description: string | null
  seo_og_image_id: string | null
  cta_label: string
  cta_href: string
}

export type ContentBodyByKind = {
  landing_page: LandingPageBody
  section: SectionVersionBody
  legal_page: LegalPageBody
  service_group: ServiceGroupBody
  service: ServiceBody
  project: ProjectBody
  proof_figure: ProofFigureBody
  testimonial: TestimonialBody
  client_logo: ClientLogoBody
  settings: SettingsBody
}

/* -------------------------------------------------------------------------- */
/* Public response shapes                                                     */
/* -------------------------------------------------------------------------- */

export type PublicHeroData = {
  eyebrow: string | null
  heading: string
  body: string | null
  primary_cta: { label: string; href: string }
  secondary_cta: { label: string; href: string }
}

export type PublicProofFigure = {
  label: string
  value: string
  prefix: string | null
  suffix: string | null
}

export type PublicProofData = {
  items: PublicProofFigure[]
}

export type PublicService = {
  title: string
  summary: string
}

export type PublicServiceGroup = {
  title: string
  items: PublicService[]
}

export type PublicServicesData = {
  heading: string
  intro: string | null
  nav_label: string
  groups: PublicServiceGroup[]
}

export type PublicNotSureData = {
  heading: string
  body: string | null
  cta: { label: string; href: string }
}

export type PublicProject = {
  id: string
  title: string
  client: string | null
  client_need: string
  built: string
  technologies: string[]
  result: string | null
  images: PublicImage[]
}

export type PublicWorkData = {
  heading: string
  intro: string | null
  nav_label: string
  items: PublicProject[]
}

export type PublicProcessData = {
  heading: string
  intro: string | null
  nav_label: string
  stages: ProcessStage[]
  assurances: ProcessAssurance[]
}

export type PublicAboutData = {
  heading: string
  nav_label: string
  body: string[]
  image: PublicImage | null
}

export type PublicTestimonial = {
  id: string
  quote: string
  name: string | null
  role: string | null
  company: string | null
}

export type PublicTestimonialsData = {
  heading: string
  items: PublicTestimonial[]
}

export type PublicFaqItem = {
  question: string
  answer: string
}

export type PublicFaqsData = {
  heading: string
  items: PublicFaqItem[]
}

export type PublicContactData = {
  heading: string
  body: string | null
  nav_label: string
  next_steps: ContactNextStep[]
  privacy_note: { text: string; link_label: string }
  form: { services: string[] }
}

export type PublicSectionDataByKey = {
  hero: PublicHeroData
  proof: PublicProofData
  services: PublicServicesData
  "not-sure": PublicNotSureData
  work: PublicWorkData
  process: PublicProcessData
  about: PublicAboutData
  testimonials: PublicTestimonialsData
  faqs: PublicFaqsData
  contact: PublicContactData
}

export type PublicSection = {
  [K in SectionKey]: {
    key: K
    type: SectionTypeByKey[K]
    nav_label: string | null
    data: PublicSectionDataByKey[K]
  }
}[SectionKey]

export type PublicSeo = {
  title: string
  description: string
  og_image: PublicImage | null
  noindex: boolean
}

export type PublicLandingPage = {
  type: "landing"
  path: "/"
  revision: number
  published_at: string | null
  seo: PublicSeo
  sections: PublicSection[]
}

export type PublicLegalPage = {
  type: "legal"
  path: LegalPath
  revision: number
  published_at: string | null
  seo: PublicSeo
  title: string
  updated_on: string
  effective_on: string | null
  blocks: LegalBlock[]
}

export type PublicPage = PublicLandingPage | PublicLegalPage

export type PublicSettingsData = {
  company: CompanyDetails
  logo: PublicImage | null
  nepal_site_url: string | null
  contact: {
    email: string
    phone: string | null
    phone_hours: string | null
    hours: {
      summary: string | null
      timezone: string
    }
  }
  locations: SettingsLocation[]
  footer_note: string | null
  footer_links: FooterLink[]
  seo_defaults: {
    title_suffix: string | null
    description: string | null
    og_image: PublicImage | null
  }
  cta: { label: string; href: string }
}

export type PublicSettings = {
  revision: number
  data: PublicSettingsData
}

export type RouteItem = {
  path: string
  type: "landing" | "legal"
  label: string | null
  lastmod: string
  noindex: boolean
}

/* -------------------------------------------------------------------------- */
/* Shared item chrome                                                         */
/* -------------------------------------------------------------------------- */

/** Shape inferred; the reference says "one per gate" without naming fields. */
export type GateIssue = {
  code: string
  message: string
  field?: string
}

export type ItemSummary = {
  id: string
  kind: ContentKind
  title: string
  status: ContentStatus
  revision: number
  updated_by: string
  updated_at: string
  archived?: boolean
}

export type ItemChrome = {
  status: ContentStatus
  revision: number
  updated_by: string
  updated_at: string
  blockers: GateIssue[]
  warnings: GateIssue[]
}

export type VersionSummary = {
  id: string
  revision: number
  status: Extract<ContentStatus, "draft" | "in_review" | "published">
  created_by: string
  created_at: string
  updated_at: string
  published_at: string | null
}

/* -------------------------------------------------------------------------- */
/* Operations                                                                 */
/* -------------------------------------------------------------------------- */

export type EnquiryNote = {
  body: string
  author_id: string
  created_at: string
}

export type Enquiry = {
  id: string
  name: string
  email: string
  company: string | null
  service: string | null
  message: string
  source_path: string
  consent_notice_version: string
  status: EnquiryStatus
  created_at: string
  first_replied_at: string | null
  notes: EnquiryNote[]
}

export type EnquirySummary = Omit<Enquiry, "message" | "notes">

export type Approval = {
  id: string
  subject_kind: ApprovalSubjectKind
  /** Inferred; the reference names the kind but not the link key. */
  subject_id: string
  approved_by_name: string
  approved_by_email: string | null
  approved_on: string
  expires_on: string | null
  scopes: ApprovalScope[]
  evidence_media_id: string | null
  recorded_by: string
  state: ApprovalState
  revocation_note?: string | null
}

export type StaffAccount = {
  user_id: string
  display_name: string
  email: string
  role: StaffRole
  active: boolean
  mfa_status: MfaStatus
  last_sign_in_at: string | null
}

export type AuditRow = {
  actor_id: string | null
  action: string
  entity_kind: string
  entity_id: string
  version_id?: string
  page_id?: string
  path?: string
  revision?: number
  affected_rows?: number
  created_at: string
}

export type SignInRow = {
  staff_id: string | null
  outcome: SignInOutcome
  ip_hash: string
  user_agent_hash: string
  occurred_at: string
}

/** The reference names the three states but no row fields; these are inferred. */
export type RevalidationRow = {
  status: RevalidationStatus
  path?: string
  attempts?: number
  last_error?: string | null
}

/** Counts inferred from the dashboard summary in ADMIN.md. */
export type DashboardSummary = {
  drafts: number
  in_review: number
  new_enquiries: number
  expiring_approvals: number
  failed_revalidation: number
}
