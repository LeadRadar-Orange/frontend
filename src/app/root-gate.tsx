import { AppShell } from "@/app/app-shell"
import { LandingPage } from "@/features/landing/landing-page"
import { useMe } from "@/hooks/use-session"

/**
 * Root route gate for `/`:
 * - Authenticated users enter `AppShell` (which renders `HomePage` at `index: true`).
 * - Unauthenticated visitors (or failed session checks) see `LandingPage` directly.
 */
export function RootGate() {
  const me = useMe()

  if (me.isPending) {
    return (
      <div
        className="landing-surface min-h-svh bg-[#ffffff]"
        aria-busy="true"
      />
    )
  }

  if (me.data) {
    return <AppShell />
  }

  return <LandingPage />
}
