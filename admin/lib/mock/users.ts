import type { AdminInvite, AdminUser } from "@/lib/api/types"

/** Sample staff accounts shaped like `AdminUser`. */
export const STAFF_RECORDS: AdminUser[] = [
  {
    id: "staff-sandesh",
    name: "Sandesh Thapa",
    email: "sandesh@leafclutch.co.uk",
    role: "Admin",
    mfa_enrolled_at: "2026-08-02T09:00:00Z",
    last_sign_in_at: "2026-11-29T08:40:00Z",
    last_seen_at: "2026-11-29T08:55:00Z",
    disabled_at: null,
    created_at: "2026-06-01T09:00:00Z",
    updated_at: "2026-11-01T10:00:00Z",
  },
  {
    id: "staff-susan",
    name: "Susan Adeyemi",
    email: "susan@leafclutch.co.uk",
    role: "Admin",
    mfa_enrolled_at: "2026-08-04T10:20:00Z",
    last_sign_in_at: "2026-11-28T17:10:00Z",
    last_seen_at: "2026-11-28T17:42:00Z",
    disabled_at: null,
    created_at: "2026-06-01T09:05:00Z",
    updated_at: "2026-10-20T11:30:00Z",
  },
  {
    id: "staff-rakesh",
    name: "Rakesh Menon",
    email: "rakesh@leafclutch.co.uk",
    role: "Editor",
    mfa_enrolled_at: "2026-09-11T08:15:00Z",
    last_sign_in_at: "2026-11-28T09:05:00Z",
    last_seen_at: "2026-11-28T09:30:00Z",
    disabled_at: null,
    created_at: "2026-09-10T14:00:00Z",
    updated_at: "2026-09-10T14:00:00Z",
  },
  {
    id: "staff-chloe",
    name: "Chloe Bennett",
    email: "chloe@leafclutch.co.uk",
    role: "Editor",
    mfa_enrolled_at: null,
    last_sign_in_at: null,
    last_seen_at: null,
    disabled_at: "2026-11-15T12:00:00Z",
    created_at: "2026-10-01T09:00:00Z",
    updated_at: "2026-11-15T12:00:00Z",
  },
]

/** Sample pending invites shaped like `AdminInvite`. */
export const INVITE_RECORDS: AdminInvite[] = [
  {
    id: "invite-1",
    name: "Imogen Clarke",
    email: "imogen@leafclutch.co.uk",
    role: "Editor",
    expires_at: "2026-12-04T09:00:00Z",
    created_at: "2026-11-27T09:00:00Z",
    invited_by: { id: "staff-susan", name: "Susan" },
  },
  {
    id: "invite-2",
    name: "Marcus Webb",
    email: "marcus@leafclutch.co.uk",
    role: "Editor",
    expires_at: "2026-12-02T15:30:00Z",
    created_at: "2026-11-25T15:30:00Z",
    invited_by: { id: "staff-sandesh", name: "Sandesh" },
  },
]
