"use server"

import { revalidatePath } from "next/cache"

import {
  createInvite,
  patchUser,
  resetUserMfa,
  resetUserPassword,
  resendInvite,
  revokeInvite,
} from "@/lib/api/users"
import type { AdminUser, Invite, InviteCreate, UserPatch } from "@/lib/api/types"
import { actionFailure, type ActionResult } from "./result"

export async function saveUser(input: {
  id: string
  patch: UserPatch
  path: string
}): Promise<ActionResult<AdminUser>> {
  try {
    const user = await patchUser(input.id, input.patch)

    revalidatePath(input.path)

    return { ok: true, data: user }
  } catch (error) {
    return actionFailure(error)
  }
}

export async function inviteUser(input: {
  invite: InviteCreate
  path: string
}): Promise<ActionResult<Invite>> {
  try {
    const invite = await createInvite(input.invite)

    revalidatePath(input.path)

    return { ok: true, data: invite }
  } catch (error) {
    return actionFailure(error)
  }
}

export async function resetUserPasswordAction(input: {
  id: string
  path: string
}): Promise<ActionResult<null>> {
  try {
    await resetUserPassword(input.id)

    revalidatePath(input.path)

    return { ok: true, data: null }
  } catch (error) {
    return actionFailure(error)
  }
}

export async function resetUserMfaAction(input: {
  id: string
  path: string
}): Promise<ActionResult<null>> {
  try {
    await resetUserMfa(input.id)

    revalidatePath(input.path)

    return { ok: true, data: null }
  } catch (error) {
    return actionFailure(error)
  }
}

export async function revokeInviteAction(input: {
  id: string
  path: string
}): Promise<ActionResult<null>> {
  try {
    await revokeInvite(input.id)

    revalidatePath(input.path)

    return { ok: true, data: null }
  } catch (error) {
    return actionFailure(error)
  }
}

export async function resendInviteAction(input: {
  id: string
  path: string
}): Promise<ActionResult<null>> {
  try {
    await resendInvite(input.id)

    revalidatePath(input.path)

    return { ok: true, data: null }
  } catch (error) {
    return actionFailure(error)
  }
}
