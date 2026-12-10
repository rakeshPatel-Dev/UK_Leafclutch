import "server-only"

import { cacheLife } from "next/cache"

import { authedRequest, listAllPages } from "./server"
import type { AdminInvite, AdminUser, Invite, InviteCreate, UserPatch } from "./types"

const USERS_PATH = "/admin/users"

export async function listUsers(): Promise<AdminUser[]> {
  // Private cache: session-scoped, reused by the client router for the stale window.
  "use cache: private"
  cacheLife({ stale: 60 })

  return listAllPages<AdminUser>(USERS_PATH)
}

export async function readUser(id: string): Promise<AdminUser> {
  return authedRequest<AdminUser>(`${USERS_PATH}/${id}`)
}

export async function listInvites(): Promise<AdminInvite[]> {
  "use cache: private"
  cacheLife({ stale: 60 })

  return listAllPages<AdminInvite>(`${USERS_PATH}/invites`, { status: "pending" })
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
