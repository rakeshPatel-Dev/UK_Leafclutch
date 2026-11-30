"use client"

import { ArrowLeft, Eye, EyeOff, LoaderCircle } from "lucide-react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { OtpInput } from "@/features/auth/otp-input"

type Step = "credentials" | "mfa"

function blankCode(): string[] {
  return Array(6).fill("")
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function BrandLockup() {
  return (
    <div className="flex">
      <Image
        src="/brand/leafclutch.png"
        alt="Leafclutch"
        width={720}
        height={218}
        preload
        className="h-10 w-auto sm:h-12"
      />
    </div>
  )
}

export function SignInScreen() {
  const router = useRouter()
  const [step, setStep] = useState<Step>("credentials")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [code, setCode] = useState<string[]>(blankCode)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const address = email.trim()
    if (!address.includes("@")) {
      setError("Enter a valid email address.")
      return
    }
    if (password.length === 0) {
      setError("Enter your password.")
      return
    }

    setError(null)
    setPending(true)
    await wait(700)
    setPending(false)
    setStep("mfa")
  }

  async function verify(value: string) {
    if (pending) return

    if (!/^\d{6}$/.test(value)) {
      setError("Enter all six digits from your authenticator app.")
      return
    }

    setError(null)
    setPending(true)
    await wait(700)
    setPending(false)
    setEmail("")
    setPassword("")
    setCode(blankCode())
    setShowPassword(false)
    setStep("credentials")
    router.push("/")
  }

  function handleCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void verify(code.join(""))
  }

  function back() {
    setStep("credentials")
    setCode(blankCode())
    setError(null)
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 px-5 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-4xl border bg-card shadow-sm lg:grid-cols-[minmax(0,1fr)_460px]">
        <aside className="hidden flex-col justify-between gap-12 border-r bg-muted/30 p-10 lg:flex">
          <BrandLockup />

          <div>
            <p className="text-sm font-medium tracking-[0.12em] text-muted-foreground uppercase">
              Content desk
            </p>
            <p className="mt-4 max-w-sm text-[28px] leading-[1.15] font-semibold tracking-[-0.03em] text-balance">
              Everything the site says, in one place.
            </p>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-pretty text-muted-foreground">
              Draft, review and publish the pages, proof and policies behind leafclutch.co.uk.
            </p>
          </div>

          <ul className="flex flex-col gap-3 text-sm text-muted-foreground">
            <li className="flex items-center gap-2.5">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-green" />
              Draft, review and publish
            </li>
            <li className="flex items-center gap-2.5">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-green" />
              Admin and Editor roles
            </li>
            <li className="flex items-center gap-2.5">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-green" />
              Every action in the audit log
            </li>
          </ul>
        </aside>

        <section className="p-7 sm:p-10">
          <div className="mb-8 lg:hidden">
            <BrandLockup />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl leading-tight font-semibold tracking-[-0.03em] sm:text-[28px]">
              {step === "credentials" ? "Sign in" : "Two-step verification"}
            </h1>
            <Badge
              variant="outline"
              className="hidden border-dashed text-muted-foreground sm:inline-flex"
            >
              Preview
            </Badge>
          </div>
          <p className="mt-2 text-[15px] text-pretty text-muted-foreground">
            {step === "credentials" ? (
              "Use your Leafclutch staff account."
            ) : (
              <>
                Enter the six-digit code from your authenticator app for{" "}
                <span className="font-medium text-foreground">{email.trim()}</span>.
              </>
            )}
          </p>

          {step === "credentials" ? (
            <form
              noValidate
              aria-busy={pending}
              onSubmit={handleCredentials}
              className="mt-8 flex flex-col gap-5"
            >
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  value={email}
                  aria-describedby={error ? "sign-in-error" : undefined}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    className="pr-12"
                    value={password}
                    aria-describedby={error ? "sign-in-error" : undefined}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" className="size-4" />
                    ) : (
                      <Eye aria-hidden="true" className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              {error ? (
                <p
                  id="sign-in-error"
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
                    Signing in…
                  </>
                ) : (
                  "Continue"
                )}
              </Button>

              <p className="text-sm text-pretty text-muted-foreground">
                Forgotten your password? Ask an administrator to reset it.
              </p>
            </form>
          ) : (
            <form
              noValidate
              aria-busy={pending}
              onSubmit={handleCode}
              className="mt-8 flex flex-col gap-6"
            >
              <div className="grid gap-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-medium">Authenticator code</p>
                  <p className="text-sm text-muted-foreground">6 digits</p>
                </div>
                <OtpInput
                  value={code}
                  onChange={(next) => {
                    setCode(next)
                    setError(null)
                  }}
                  onComplete={verify}
                  disabled={pending}
                  invalid={Boolean(error)}
                  describedBy={error ? "sign-in-error" : undefined}
                />
                <p className="text-sm text-pretty text-muted-foreground">
                  Open your authenticator app and enter the current code.
                </p>
              </div>

              {error ? (
                <p
                  id="sign-in-error"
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
                    Verifying…
                  </>
                ) : (
                  "Verify and sign in"
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={back}
                disabled={pending}
              >
                <ArrowLeft aria-hidden="true" className="size-4" />
                Use a different account
              </Button>
            </form>
          )}

          <p className="mt-8 border-t pt-5 text-sm text-pretty text-muted-foreground">
            Authentication is not connected yet. Any details open the dashboard.
          </p>
        </section>
      </div>
    </main>
  )
}
