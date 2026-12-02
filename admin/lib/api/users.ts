import "server-only"

import { authedRequest } from "./server"
import type {
  AdminInvite,
  AdminUser,
  AdminUserList,
  Invite,
  InviteCreate,
  InviteList,
  UserPatch,
} from "./types"

const USERS_PATH = "/admin/users"
const PAGE_LIMIT = 100

export async function listUsers(): Promise<AdminUser[]> {
  const items: AdminUser[] = []
  let cursor: string | null = null

  do {
    const query = new URLSearchParams({ limit: String(PAGE_LIMIT) })
    if (cursor) query.set("cursor", cursor)

    const page = await authedRequest<AdminUserList>(`${USERS_PATH}?${query.toString()}`)
    items.push(...page.items)
    cursor = page.next_cursor
  } while (cursor)

  return items
}

export async function listInvites(): Promise<AdminInvite[]> {
  const items: AdminInvite[] = []
  let cursor: string | null = null

  do {
    const query = new URLSearchParams({ limit: String(PAGE_LIMIT), status: "pending" })
    if (cursor) query.set("cursor", cursor)

    const page = await authedRequest<InviteList>(`${USERS_PATH}/invites?${query.toString()}`)
    items.push(...page.items)
    cursor = page.next_cursor
  } while (cursor)

  return items
}

export async function createInvite(body: InviteCreate): Promise<Invite> {
  return authedRequest<Invite>(`${USERS_PATH}/invites`, { method: "POST", body })
}

export async function patchUser(id: string, body: UserPatch): Promise<AdminUser> {
  return authedRequest<AdminUser>(`${USERS_PATH}/${id}`, { method: "PATCH", body })
}

export async function resetUserPassword(id: string): Promise<void> {
  await authedRequest<void>(`${USERS_PATH}/${id}/password-reset`, { method: "POST" })
}

export async function resetUserMfa(id: string): Promise<void> {
  await authedRequest<void>(`${USERS_PATH}/${id}/mfa/reset`, { method: "POST" })
}

export async function revokeInvite(id: string): Promise<void> {
  await authedRequest<void>(`${USERS_PATH}/invites/${id}`, { method: "DELETE" })
}

export async function resendInvite(id: string): Promise<void> {
  await authedRequest<void>(`${USERS_PATH}/invites/${id}/resend`, { method: "POST" })
}
