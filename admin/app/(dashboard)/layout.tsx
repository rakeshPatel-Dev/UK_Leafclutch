import type { Metadata } from "next"
import { SessionProvider } from "@/components/providers/session-provider"
import { PickerRecordsProvider } from "@/components/providers/picker-records-provider"
import { AppSidebar } from "@/components/layout/app-sidebar"
import { AppTopbar } from "@/components/layout/app-topbar"
import { PageTransition } from "@/components/shared/page-transition"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { loadPickerRecords } from "@/lib/api/pickers"
import { requireSessionUser } from "@/lib/auth/server"

export const metadata: Metadata = {
  title: {
    default: "Dashboard | Leafclutch Admin",
    template: "%s | Leafclutch Admin",
  },
}

export const instant = false

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Check the session first: `GET /auth/me` enforces the idle boundary, refreshes
  // the idle timer and redirects to sign-in on a 401. Doing the picker read in
  // parallel let its 401 reject first and surface as a 500 instead.
  const user = await requireSessionUser()
  const pickerRecords = await loadPickerRecords()

  return (
    <SessionProvider user={user}>
      <PickerRecordsProvider records={pickerRecords}>
        <SidebarProvider>
          <AppSidebar />
          <SidebarInset>
            <AppTopbar />
            <div className="flex min-h-0 flex-1 px-5 py-8 lg:px-10 lg:py-10">
              <PageTransition className="flex min-h-0 min-w-0 flex-1 flex-col">
                {children}
              </PageTransition>
            </div>
          </SidebarInset>
        </SidebarProvider>
      </PickerRecordsProvider>
    </SessionProvider>
  )
}
