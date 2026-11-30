import type { SettingsTabId } from "@/lib/types/fields"
import type { FormValues } from "@/lib/types/forms"

/** Sample site settings shaped like `SiteSettingsData`, split by tab. */
export const SETTINGS_VALUES: Record<SettingsTabId, FormValues> = {
  company: {
    collection: "site-settings",
    legal_name: "Leafclutch UK Ltd",
    country_of_incorporation: "England and Wales",
    geographic_address: "12 Wellington Street\nLeeds LS1 4DL\nUnited Kingdom",
  },
  contact: {
    collection: "site-settings",
    contact_email: "hello@leafclutch.co.uk",
    phone: "+44 113 000 0000",
  },
  registration: {
    collection: "site-settings",
    home_registry: "Companies House",
    registration_number: "12345678",
    head_office_location: "Leeds, United Kingdom",
    legal_form: "Private limited company",
    limited_liability_status: "Limited",
    insolvency_information: "",
    vat_number: "GB123456789",
  },
  hours: {
    collection: "site-settings",
    working_hours: [
      { day: "Monday", closed: false, opens: "09:00", closes: "17:30" },
      { day: "Tuesday", closed: false, opens: "09:00", closes: "17:30" },
      { day: "Wednesday", closed: false, opens: "09:00", closes: "17:30" },
      { day: "Thursday", closed: false, opens: "09:00", closes: "17:30" },
      { day: "Friday", closed: false, opens: "09:00", closes: "16:00" },
      { day: "Saturday", closed: true, opens: null, closes: null },
      { day: "Sunday", closed: true, opens: null, closes: null },
    ],
  },
  footer: {
    collection: "site-settings",
    footer_links: [
      { label: "Services", href: "/services" },
      { label: "Work", href: "/work" },
      { label: "Contact", href: "/contact" },
    ],
  },
  seo: {
    collection: "site-settings",
    seo_defaults: {
      meta_title: "Leafclutch UK — software that earns its place",
      meta_description:
        "A small UK studio that designs, builds and supports software for teams with real work to do.",
      default_social_image_media_id: "media-og-default",
    },
  },
}
