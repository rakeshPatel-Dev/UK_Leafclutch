import type { Metadata } from "next"
import { Manrope } from "next/font/google"
import "./globals.css"
import { AppProviders } from "@/components/providers/app-providers"
import { ToastProvider } from "@/components/providers/toast-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

const manrope = Manrope({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
})

export const metadata: Metadata = {
  title: "Admin Panel | Leafclutch",
  description: "Content management for the Leafclutch UK website.",
  appleWebApp: { title: "Admin" },
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={cn("h-full", "antialiased", manrope.variable)}>
      <body className="flex min-h-full flex-col bg-background font-sans">
        <ToastProvider>
          <AppProviders>
            <TooltipProvider>{children}</TooltipProvider>
          </AppProviders>
        </ToastProvider>
      </body>
    </html>
  )
}
