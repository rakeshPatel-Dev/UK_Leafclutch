import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "No access" }

export default function Page() {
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
        <h1 className="mt-8 text-2xl font-semibold tracking-[-0.03em]">No access</h1>
        <p className="mt-2 text-[15px] text-pretty text-muted-foreground">
          Your account does not have permission for that area. The action was not performed and
          nothing was changed.
        </p>
        <Button nativeButton={false} render={<Link href="/" />} className="mt-6 w-full" size="lg">
          Back to the dashboard
        </Button>
      </div>
    </main>
  )
}
