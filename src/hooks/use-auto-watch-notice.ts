import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { apiPaths, invalidateApi } from "@/api/cache"
import type { AutoWatched } from "@/api/extra"
import { useUnwatchCompanyEndpoint } from "@/api/generated/alerts/alerts"

/** What a change of watching touches: the bells in lists, the watch rules and the inbox. */
export const watchPaths = [
  apiPaths.leads,
  apiPaths.companies,
  apiPaths.alerts,
  apiPaths.notifications,
]

/**
 * After an action that also started watching the company (Send to HubSpot, Draft outreach: backend ТЗ B4):
 * "Now watching X" with Undo, and the bells on the page catch up.
 */
export function useAutoWatchNotice() {
  const queryClient = useQueryClient()
  const unwatch = useUnwatchCompanyEndpoint({
    mutation: {
      onSuccess: () => void invalidateApi(queryClient, ...watchPaths),
    },
  })
  return (result: AutoWatched, company: { id: string; name: string }) => {
    if (!result.auto_watched) return
    void invalidateApi(queryClient, ...watchPaths)
    toast(`Now watching ${company.name}`, {
      description:
        "You work on this lead, so we tell you when anything happens there.",
      action: {
        label: "Undo",
        onClick: () => unwatch.mutate({ id: company.id }),
      },
    })
  }
}
