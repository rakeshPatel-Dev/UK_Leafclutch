import type { EnquiryDetail } from "@/lib/api/types"

/** Sample enquiries shaped like `EnquiryDetail`. */
export const ENQUIRY_RECORDS: EnquiryDetail[] = [
  {
    id: "enq-1",
    name: "Priya Raman",
    email: "priya.raman@northwind.example",
    company: "Northwind Logistics",
    service_id: "svc-web-development",
    service_label: "Web development",
    message:
      "We run dispatch from three spreadsheets and want one board the whole team can see. Can you take a look at what we have before quoting?",
    source_page: "/contact",
    consent_notice_version_label: "Privacy notice v4",
    status: "New",
    first_replied_at: null,
    created_at: "2026-11-28T08:42:00Z",
    notes: [],
  },
  {
    id: "enq-2",
    name: "Tom Okafor",
    email: "tom@halcyon.example",
    company: "Halcyon Retail",
    service_id: "svc-platform-support",
    service_label: "Platform support",
    message:
      "Our storefront is fine in the week and falls over in the sale. We need someone on call for the next three months.",
    source_page: "/services/platform-support",
    consent_notice_version_label: "Privacy notice v4",
    status: "In progress",
    first_replied_at: "2026-11-27T10:15:00Z",
    created_at: "2026-11-26T16:20:00Z",
    notes: [
      {
        id: "note-1",
        body: "Called back. Wants a proposal for December to February, with a named engineer.",
        author: { id: "staff-susan", name: "Susan" },
        created_at: "2026-11-27T10:20:00Z",
      },
    ],
  },
  {
    id: "enq-3",
    name: "Meera Shah",
    email: "meera.shah@amberhealth.example",
    company: "Amber Health",
    service_label: "Technical audits",
    message:
      "We inherited a codebase with no tests and a release process nobody understands. What would an audit cover?",
    source_page: "/contact",
    consent_notice_version_label: "Privacy notice v4",
    status: "In progress",
    first_replied_at: "2026-11-25T09:05:00Z",
    created_at: "2026-11-24T14:11:00Z",
    notes: [
      {
        id: "note-2",
        body: "Sent the audit outline. Waiting on repository access.",
        author: { id: "staff-rakesh", name: "Rakesh" },
        created_at: "2026-11-25T09:10:00Z",
      },
    ],
  },
  {
    id: "enq-4",
    name: "Daniel Whitfield",
    email: "daniel@fieldnotes.example",
    company: "Field Notes",
    service_label: "Web development",
    message:
      "The archive needs an offline reading mode and a way to publish the weekly issue without me touching code.",
    source_page: "/work/field-notes",
    consent_notice_version_label: "Privacy notice v3",
    status: "Closed",
    first_replied_at: "2026-11-18T11:00:00Z",
    created_at: "2026-11-17T09:30:00Z",
    notes: [
      {
        id: "note-3",
        body: "Out of scope for this quarter. Agreed to revisit in February.",
        author: { id: "staff-susan", name: "Susan" },
        created_at: "2026-11-18T11:05:00Z",
      },
    ],
  },
  {
    id: "enq-5",
    name: "Aisha Bello",
    email: "aisha.bello@example.com",
    company: null,
    service_label: "Product design",
    message:
      "I am a founder looking for a design partner for a booking product. Do you work with pre-revenue teams?",
    source_page: "/contact",
    consent_notice_version_label: "Privacy notice v4",
    status: "New",
    first_replied_at: null,
    created_at: "2026-11-28T07:05:00Z",
    notes: [],
  },
  {
    id: "enq-6",
    name: "Rob Ellison",
    email: "rob@ellisonpartners.example",
    company: "Ellison Partners",
    service_label: "Team embedding",
    message:
      "We need two engineers inside our team for a six-month migration. Can you share day rates and availability?",
    source_page: "/services/team-embedding",
    consent_notice_version_label: "Privacy notice v3",
    status: "Closed",
    first_replied_at: "2026-11-12T15:45:00Z",
    created_at: "2026-11-11T12:00:00Z",
    notes: [],
  },
]
