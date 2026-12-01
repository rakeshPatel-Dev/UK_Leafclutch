"use client"

import { LoaderCircle } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MfaForm } from "@/features/auth/mfa-form"

type Step =
  "checking" | "password" | "mfa" | "enrol" | "request" | "sent" | "expired" | "unconfigured"

type AuthResponse = {
  step?: "done" | "mfa" | "enrol"
  qrCode?: string
  secret?: string
  email?: string
  error?: { message?: string }
}

async function postAuth(path: string, body?: unknown): Promise<AuthResponse> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  const data = (await response.json().catch(() => null)) as AuthResponse | null

  if (!response.ok) {
    throw new Error(data?.error?.message ?? "Something went wrong. Try again.")
  }

  return data ?? {}
}

function readHashTokens(): { accessToken: string; refreshToken: string } | null {
  const hash = window.location.hash.replace(/^#/, "")
  if (hash.length === 0) return null

  const params = new URLSearchParams(hash)
  const accessToken = params.get("access_token")
  const refreshToken = params.get("refresh_token")

  if (!accessToken || !refreshToken) return null

  return { accessToken, refreshToken }
}

export function ResetPasswordScreen({
  error: initialError,
  requestMode,
  configured,
}: {
  error?: string
  requestMode: boolean
  configured: boolean
}) {
  const router = useRouter()
  const checked = useRef(false)
  const [step, setStep] = useState<Step>(
    !configured ? "unconfigured" : requestMode ? "request" : initialError ? "expired" : "checking",
  )
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [enrolment, setEnrolment] = useState<{ qrCode: string; secret: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!configured || checked.current || requestMode || initialError) return
    checked.current = true

    async function check() {
      const tokens = readHashTokens()

      try {
        if (tokens) {
          await postAuth("/api/auth/recovery/exchange", tokens)
          window.history.replaceState(null, "", window.location.pathname)
        }

        const response = await fetch("/api/auth/recovery/session")
        const data = (await response.json().catch(() => null)) as AuthResponse | null

        if (!response.ok) {
          setStep("expired")
          return
        }

        setEmail(data?.email ?? "")
        setStep("password")
      } catch {
        setStep("expired")
      }
    }

    void check()
  }, [configured, initialError, requestMode])

  function finish() {
    router.replace("/")
    router.refresh()
  }

  async function startEnrol() {
    const data = await postAuth("/api/auth/mfa/enrol")

    if (data.step === "mfa") {
      setStep("mfa")
      return
    }
    if (data.step === "done") {
      finish()
      return
    }
    if (data.qrCode && data.secret) {
      setEnrolment({ qrCode: data.qrCode, secret: data.secret })
      setStep("enrol")
      return
    }

    setError("The authenticator could not be set up. Try again.")
  }

  async function handlePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    if (password.length < 12) {
      setError("Use a password of at least 12 characters.")
      return
    }
    if (password !== confirmation) {
      setError("The passwords do not match.")
      return
    }

    setError(null)
    setPending(true)

    try {
      const data = await postAuth("/api/auth/reset-password/complete", { password })

      if (data.step === "done") {
        finish()
        return
      }
      if (data.step === "mfa") {
        setStep("mfa")
        return
      }

      await startEnrol()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The password could not be changed.")
    } finally {
      setPending(false)
    }
  }

  async function verify(code: string) {
    if (!/^\d{6}$/.test(code)) {
      setError("Enter all six digits from your authenticator app.")
      return
    }

    setError(null)
    setPending(true)

    try {
      const data = await postAuth("/api/auth/mfa/verify", { code })

      if (data.step === "enrol") {
        await startEnrol()
        return
      }

      finish()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "That code was not accepted.")
    } finally {
      setPending(false)
    }
  }

  async function handleRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    if (!email.trim().includes("@")) {
      setError("Enter a valid email address.")
      return
    }

    setError(null)
    setPending(true)

    try {
      await postAuth("/api/auth/reset-password/request", { email: email.trim() })
      setStep("sent")
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The request failed. Try again.")
    } finally {
      setPending(false)
    }
  }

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

        {step === "checking" ? (
          <p className="mt-8 flex items-center gap-2 text-[15px] text-muted-foreground">
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Checking your reset link…
          </p>
        ) : null}

        {step === "unconfigured" ? (
          <>
            <h1 className="mt-8 text-2xl font-semibold tracking-[-0.03em]">
              Authentication is not configured
            </h1>
            <p className="mt-2 text-[15px] text-pretty text-muted-foreground">
              Set the Supabase server variables before resetting a password.
            </p>
            <Button
              nativeButton={false}
              render={<Link href="/login" />}
              className="mt-6 w-full"
              size="lg"
            >
              Back to sign in
            </Button>
          </>
        ) : null}

        {step === "expired" ? (
          <>
            <h1 className="mt-8 text-2xl font-semibold tracking-[-0.03em]">
              This reset link has expired
            </h1>
            <p className="mt-2 text-[15px] text-pretty text-muted-foreground">
              Request a new link, or ask an Admin to reset your password.
            </p>
            <Button className="mt-6 w-full" size="lg" onClick={() => setStep("request")}>
              Request a new link
            </Button>
            <Button
              nativeButton={false}
              render={<Link href="/login" />}
              variant="ghost"
              className="mt-2 w-full"
              size="lg"
            >
              Back to sign in
            </Button>
          </>
        ) : null}

        {step === "password" ? (
          <>
            <h1 className="mt-8 text-2xl font-semibold tracking-[-0.03em]">Set a new password</h1>
            <p className="mt-2 text-[15px] text-pretty text-muted-foreground">
              {email ? `For ${email}. ` : ""}Use at least 12 characters.
            </p>

            <form noValidate onSubmit={handlePassword} className="mt-8 flex flex-col gap-5">
              <div className="grid gap-2">
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  autoFocus
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError(null)
                  }}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="confirm-password">Confirm password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmation}
                  onChange={(event) => {
                    setConfirmation(event.target.value)
                    setError(null)
                  }}
                />
              </div>

              {error ? (
                <p
                  role="alert"
                  className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-pretty text-destructive"
                >
                  {error}
                </p>
              ) : null}

              <Button type="submit" size="lg" className="w-full" disabled={pending}>
                {pending ? (
                  <>
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin motion-reduce:animate-none"
                    />
                    Saving…
                  </>
                ) : (
                  "Save password"
                )}
              </Button>
            </form>
          </>
        ) : null}

        {step === "mfa" ? (
          <>
            <h1 className="mt-8 text-2xl font-semibold tracking-[-0.03em]">
              Two-step verification
            </h1>
            <p className="mt-2 text-[15px] text-pretty text-muted-foreground">
              Enter the current code from your authenticator app.
            </p>
            <MfaForm email={email} busy={pending} error={error} onSubmit={verify} />
          </>
        ) : null}

        {step === "enrol" && enrolment ? (
          <>
            <h1 className="mt-8 text-2xl font-semibold tracking-[-0.03em]">
              Set up two-step verification
            </h1>
            <p className="mt-2 text-[15px] text-pretty text-muted-foreground">
              Add this account to your authenticator app before continuing.
            </p>
            <MfaForm
              qrCode={enrolment.qrCode}
              secret={enrolment.secret}
              busy={pending}
              error={error}
              onSubmit={verify}
            />
          </>
        ) : null}

        {step === "request" ? (
          <>
            <h1 className="mt-8 text-2xl font-semibold tracking-[-0.03em]">Reset your password</h1>
            <p className="mt-2 text-[15px] text-pretty text-muted-foreground">
              We will email a reset link if the address belongs to a staff account.
            </p>

            <form noValidate onSubmit={handleRequest} className="mt-8 flex flex-col gap-5">
              <div className="grid gap-2">
                <Label htmlFor="reset-email">Email</Label>
                <Input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setError(null)
                  }}
                />
              </div>

              {error ? (
                <p
                  role="alert"
                  className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-pretty text-destructive"
                >
                  {error}
                </p>
              ) : null}

              <Button type="submit" size="lg" className="w-full" disabled={pending}>
                {pending ? (
                  <>
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin motion-reduce:animate-none"
                    />
                    Sending…
                  </>
                ) : (
                  "Send reset link"
                )}
              </Button>

              <Button
                nativeButton={false}
                render={<Link href="/login" />}
                variant="ghost"
                className="w-full"
                size="lg"
              >
                Back to sign in
              </Button>
            </form>
          </>
        ) : null}

        {step === "sent" ? (
          <>
            <h1 className="mt-8 text-2xl font-semibold tracking-[-0.03em]">Check your inbox</h1>
            <p className="mt-2 text-[15px] text-pretty text-muted-foreground">
              The reset link expires after one hour. Check your spam folder if it does not arrive.
            </p>
            <Button
              nativeButton={false}
              render={<Link href="/login" />}
              className="mt-6 w-full"
              size="lg"
            >
              Back to sign in
            </Button>
          </>
        ) : null}
      </div>
    </main>
  )
}
