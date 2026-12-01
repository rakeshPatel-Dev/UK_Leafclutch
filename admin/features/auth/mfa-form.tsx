"use client"

import { ArrowLeft, LoaderCircle } from "lucide-react"
import Image from "next/image"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { OtpInput } from "@/features/auth/otp-input"

function blankCode(): string[] {
  return Array(6).fill("")
}

type MfaFormProps = {
  email?: string
  qrCode?: string
  secret?: string
  busy: boolean
  error: string | null
  onSubmit: (code: string) => void
  onBack?: () => void
  backLabel?: string
}

/**
 * Shared authenticator step: first-time enrolment shows the QR and secret,
 * later sign-ins only ask for the six digits. Submitting the sixth digit is
 * the submit action.
 */
export function MfaForm({
  email,
  qrCode,
  secret,
  busy,
  error,
  onSubmit,
  onBack,
  backLabel = "Use a different account",
}: MfaFormProps) {
  const [code, setCode] = useState<string[]>(blankCode)

  function submit(value: string) {
    if (busy) return
    onSubmit(value)
  }

  return (
    <div className="mt-8 flex flex-col gap-6">
      {qrCode ? (
        <div className="flex flex-col items-center gap-4 rounded-3xl border bg-muted/30 p-5 text-center">
          <Image
            src={qrCode}
            alt="QR code for the Leafclutch admin authenticator"
            width={168}
            height={168}
            unoptimized
            className="size-42 rounded-2xl bg-white p-2"
          />
          <div className="max-w-sm">
            <p className="text-sm font-medium">Scan with your authenticator app</p>
            <p
              className="mt-2 rounded-xl bg-card px-3 py-2 font-mono text-sm break-all select-all"
              aria-label="Manual setup key"
            >
              {secret}
            </p>
            <p className="mt-2 text-sm text-pretty text-muted-foreground">
              Then enter the six-digit code it shows.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-medium">Authenticator code</p>
            <p className="text-sm text-muted-foreground">6 digits</p>
          </div>
          {email ? (
            <p className="text-sm text-pretty text-muted-foreground">
              Enter the code for <span className="font-medium text-foreground">{email}</span>.
            </p>
          ) : null}
        </div>
      )}

      <form
        noValidate
        aria-busy={busy}
        onSubmit={(event) => {
          event.preventDefault()
          submit(code.join(""))
        }}
        className="flex flex-col gap-6"
      >
        <div className="grid gap-3">
          <OtpInput
            value={code}
            onChange={(next) => {
              setCode(next)
            }}
            onComplete={submit}
            disabled={busy}
            invalid={Boolean(error)}
            describedBy={error ? "auth-error" : undefined}
          />
          <p className="text-sm text-pretty text-muted-foreground">
            Open your authenticator app and enter the current code.
          </p>
        </div>

        {error ? (
          <p
            id="auth-error"
            role="alert"
            className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-pretty text-destructive"
          >
            {error}
          </p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? (
            <>
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
              Verifying…
            </>
          ) : (
            "Verify and continue"
          )}
        </Button>

        {onBack ? (
          <Button type="button" variant="ghost" className="w-full" onClick={onBack} disabled={busy}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            {backLabel}
          </Button>
        ) : null}
      </form>
    </div>
  )
}
