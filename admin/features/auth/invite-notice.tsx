import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export type InviteNoticeState =
  "missing" | "invalid" | "expired" | "accepted" | "unconfigured" | "unavailable"

const COPY: Record<InviteNoticeState, { title: string; body: string }> = {
  missing: {
    title: "Invitation link incomplete",
    body: "Open the link from your invitation email again, or ask an Admin to resend it.",
  },
  invalid: {
    title: "Invitation not valid",
    body: "This link is not recognised. Ask an Admin to send a new invitation.",
  },
  expired: {
    title: "Invitation expired",
    body: "Invitations last seven days. Ask an Admin to send a new one.",
  },
  accepted: {
    title: "Invitation already accepted",
    body: "This account is ready. Sign in with your email address and password.",
  },
  unconfigured: {
    title: "Authentication is not configured",
    body: "Set the Supabase server variables before accepting invitations.",
  },
  unavailable: {
    title: "Invitation service unavailable",
    body: "We could not check this invitation. Try again in a moment.",
  },
}

export function InviteNotice({ state }: { state: InviteNoticeState }) {
  const copy = COPY[state]

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 px-5 py-10">
      <div className="w-full max-w-md rounded-4xl border bg-card p-8 shadow-sm">
        <Image
          src="/brand/leafclutch.png"
          alt="Leafclutch"
          width={720}
          height={218}
          className="h-9 w-auto"
        />
        <h1 className="mt-8 text-2xl font-semibold tracking-[-0.03em]">{copy.title}</h1>
        <p className="mt-2 text-[15px] text-pretty text-muted-foreground">{copy.body}</p>
        {state === "accepted" || state === "missing" || state === "invalid" ? (
          <Button
            nativeButton={false}
            render={<Link href="/login" />}
            className="mt-6 w-full"
            size="lg"
          >
            Go to sign in
          </Button>
        ) : null}
      </div>
    </main>
  )
}
