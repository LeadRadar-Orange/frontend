import { Outlet } from "react-router"

import { AppSidebar } from "@/components/layout/app-sidebar"
import { NotificationBell } from "@/components/layout/notification-bell"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { useMe, useSessionKeepAlive } from "@/hooks/use-session"

/** The sidebar on the left (it follows the theme), the page on the canvas. Rendered only inside RequireAuth. */
export function AppShell() {
  const { data: me } = useMe()
  useSessionKeepAlive(me?.id)
  if (!me) return null

  return (
    <div className="flex min-h-svh">
      <AppSidebar me={me} />
      <main className="relative flex min-w-0 flex-1 flex-col bg-canvas">
        <div className="pointer-events-none fixed top-5 right-8 z-30 flex h-8 items-center gap-1.5">
          <NotificationBell className="pointer-events-auto bg-card" />
          <ThemeToggle className="pointer-events-auto bg-card" />
        </div>
        <Outlet />
      </main>
    </div>
  )
}
