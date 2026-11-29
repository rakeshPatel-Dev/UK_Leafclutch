import type { SettingsTab } from "@/lib/types/fields"

export const SETTINGS_TABS: readonly SettingsTab[] = [
  {
    id: "company",
    title: "Company",
    description: "The legal identity shown on privacy, terms, the footer and contact.",
    groups: [
      {
        title: "Legal identity",
        fields: [
          {
            name: "legal_name",
            label: "Legal name",
            control: "text",
            requiredAtPublish: true,
            help: "The parent company's exact legal name.",
          },
          {
            name: "trading_name",
            label: "Trading name",
            control: "text",
            help: "Leave empty when the legal name is also the trading name.",
          },
          {
            name: "country",
            label: "Country",
            control: "text",
            requiredAtPublish: true,
          },
          {
            name: "address",
            label: "Legal address",
            control: "string-list",
            minItems: 2,
            maxItems: 4,
            itemMaxLength: 80,
            itemLabel: "Address line",
            addLabel: "Add address line",
            requiredAtPublish: true,
          },
        ],
      },
      {
        title: "UK establishment",
        description:
          "When this is on, the regulation 63 fields are required before the settings can publish.",
        fields: [
          {
            name: "uk_establishment",
            label: "UK establishment",
            control: "switch",
            defaultValue: false,
          },
          {
            name: "home_registry",
            label: "Home registry",
            control: "text",
            requiredWhen: { field: "uk_establishment", is: "true" },
          },
          {
            name: "registration_number",
            label: "Registration number",
            control: "text",
            requiredWhen: { field: "uk_establishment", is: "true" },
          },
          {
            name: "head_office_location",
            label: "Head office location",
            control: "text",
            requiredWhen: { field: "uk_establishment", is: "true" },
          },
          {
            name: "legal_form",
            label: "Legal form",
            control: "text",
            requiredWhen: { field: "uk_establishment", is: "true" },
          },
          {
            name: "limited_liability",
            label: "Limited liability",
            control: "text",
            requiredWhen: { field: "uk_establishment", is: "true" },
          },
          {
            name: "insolvency_information",
            label: "Insolvency information",
            control: "text",
            requiredWhen: { field: "uk_establishment", is: "true" },
          },
          {
            name: "vat_number",
            label: "VAT number",
            control: "text",
            help: "The VAT line renders only when this is set.",
          },
        ],
      },
    ],
  },
  {
    id: "brand",
    title: "Brand",
    description: "The header logo and the link to the Nepal site.",
    groups: [
      {
        title: "Identity",
        fields: [
          {
            name: "site_logo_id",
            label: "Header logo",
            control: "media",
            maxItems: 1,
            mediaRole: "site_logo",
            help: "Leave empty to use the repository asset.",
          },
          {
            name: "nepal_site_url",
            label: "Nepal site URL",
            control: "url",
            maxLength: 200,
            help: "The hreflang target. Leave empty until it is confirmed.",
          },
        ],
      },
    ],
  },
  {
    id: "contact",
    title: "Contact",
    description: "The one monitored address and the site-wide phone line.",
    groups: [
      {
        title: "Details",
        fields: [
          {
            name: "contact_email",
            label: "Contact email",
            control: "email",
            maxLength: 254,
            requiredAtPublish: true,
            help: "One monitored address for the whole site.",
          },
          {
            name: "contact_phone",
            label: "Contact phone",
            control: "text",
            maxLength: 32,
            help: "E.164 format. Setting a number also requires the hours it is answered.",
          },
          {
            name: "contact_phone_hours",
            label: "Phone hours",
            control: "text",
            requiredWhen: { field: "contact_phone", is: "set" },
            help: "The hours this line is answered.",
          },
        ],
      },
      {
        title: "Opening hours",
        fields: [
          {
            name: "hours_summary",
            label: "Hours summary",
            control: "text",
            maxLength: 120,
            help: "UK opening hours, in the site's own words.",
          },
          {
            name: "hours_timezone",
            label: "Time zone",
            control: "fixed-text",
            value: "Europe/London",
            readOnly: true,
          },
        ],
      },
    ],
  },
  {
    id: "locations",
    title: "Locations",
    description: "Real locations only. A city without a country is ambiguous.",
    groups: [
      {
        title: "Contact locations",
        fields: [
          {
            name: "locations",
            label: "Locations",
            control: "record-list",
            itemLabel: "Location",
            reorderable: true,
            fields: [
              {
                name: "name",
                label: "City",
                control: "text",
                maxLength: 60,
                required: true,
              },
              {
                name: "address",
                label: "Address",
                control: "string-list",
                minItems: 2,
                maxItems: 4,
                itemMaxLength: 80,
                itemLabel: "Address line",
                addLabel: "Add address line",
                required: true,
              },
              {
                name: "country",
                label: "Country",
                control: "text",
                required: true,
              },
              {
                name: "phone",
                label: "Phone",
                control: "text",
                maxLength: 32,
                help: "E.164 format.",
              },
              {
                name: "phone_hours",
                label: "Phone hours",
                control: "text",
                requiredWhen: { field: "phone", is: "set" },
                help: "No location time zone is stored in Phase 1 (decision 71).",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "footer",
    title: "Footer",
    description: "The short note and ordered site links. Legal links are appended from routes.",
    groups: [
      {
        title: "Footer content",
        fields: [
          {
            name: "footer_note",
            label: "Footer note",
            control: "text",
            maxLength: 160,
            help: "One line.",
          },
          {
            name: "footer_links",
            label: "Footer links",
            control: "record-list",
            itemLabel: "Link",
            reorderable: true,
            fields: [
              {
                name: "label",
                label: "Link text",
                control: "text",
                maxLength: 40,
                required: true,
              },
              {
                name: "href",
                label: "Target",
                control: "text",
                maxLength: 200,
                required: true,
                help: "An anchor or a path.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "seo",
    title: "SEO defaults",
    description: "Fallbacks used when a page omits its own metadata.",
    groups: [
      {
        title: "Defaults",
        fields: [
          {
            name: "seo_title_suffix",
            label: "Title suffix",
            control: "text",
            maxLength: 40,
            help: "Appended only when the page title does not already end with it.",
          },
          {
            name: "seo_description",
            label: "Description",
            control: "textarea",
            maxLength: 160,
            rows: 3,
            help: "Fills a page that omits its own description.",
          },
          {
            name: "seo_og_image_id",
            label: "Social image",
            control: "media",
            maxItems: 1,
            mediaRole: "og_image",
            help: "The fallback social card.",
          },
        ],
      },
    ],
  },
  {
    id: "cta",
    title: "Call to action",
    description: "The button label shared by the header and footer.",
    groups: [
      {
        title: "Button",
        fields: [
          {
            name: "cta_label",
            label: "Button label",
            control: "text",
            maxLength: 30,
            requiredAtPublish: true,
          },
          {
            name: "cta_href",
            label: "Button target",
            control: "fixed-link",
            href: "#contact",
            readOnly: true,
          },
        ],
      },
    ],
  },
]
