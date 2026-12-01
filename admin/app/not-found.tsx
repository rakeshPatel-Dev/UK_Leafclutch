import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Page not found" }

export default function NotFound() {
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
        <p className="mt-8 text-sm font-medium tracking-[0.12em] text-muted-foreground uppercase">
          404
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">Page not found</h1>
        <p className="mt-2 text-[15px] text-pretty text-muted-foreground">
          That address does not exist in the admin panel. Check the link or head back to the
          dashboard.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Button nativeButton={false} render={<Link href="/" />} size="lg">
            Back to the dashboard
          </Button>
          <Button nativeButton={false} render={<Link href="/login" />} variant="ghost" size="lg">
            Sign in
          </Button>
        </div>
      </div>
    </main>
  )
}
