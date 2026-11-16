import { CircleNotchIcon } from "@phosphor-icons/react"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { toast } from "sonner"

import { apiPaths, invalidateApi } from "@/api/cache"
import type { HubSpotPushOutExtra } from "@/api/extra"
import {
  useHubspotStatus,
  usePushToHubspot,
} from "@/api/generated/integrations/integrations"
import { ApiError, errorMessage } from "@/api/mutator"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useAutoWatchNotice } from "@/hooks/use-auto-watch-notice"

import { hubspotCopy } from "../lib/copy"

/** HubSpot's answers per status (backend integrations/router.py push_to_hubspot). */
function hubspotError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 409) return hubspotCopy.analyzeFirst
    if (error.status === 503) return hubspotCopy.unavailable
    if (error.status === 502) return `${hubspotCopy.error}: ${error.message}`
  }
  return errorMessage(error)
}

function syncedLabel(iso: string) {
  return `${hubspotCopy.badge} · ${format(new Date(iso), "d MMM, HH:mm")}`
}

/**
 * "Send to HubSpot": creates or updates the company in the CRM with the score the user sees
 * (the service in the URL) and a note with the evidence. Hidden when the integration is off. The first
 * push also starts watching the company (backend ТЗ B4).
 */
export function HubspotButton({
  companyId,
  companyName,
  serviceId,
  scored,
  syncedAt,
}: {
  companyId: string
  companyName: string
  serviceId: string | undefined
  scored: boolean
  syncedAt: string | null
}) {
  const queryClient = useQueryClient()
  const autoWatchNotice = useAutoWatchNotice()
  const status = useHubspotStatus({
    query: { staleTime: Infinity, retry: false },
  })
  const push = usePushToHubspot({
    mutation: {
      meta: { errorToast: false },
      onSuccess: (result) => {
        toast.success(
          result.created ? hubspotCopy.created : hubspotCopy.updated,
          {
            description: result.record_url ? (
              <a
                href={result.record_url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline"
              >
                {hubspotCopy.open} ↗
              </a>
            ) : undefined,
          }
        )
        void invalidateApi(queryClient, apiPaths.leads, apiPaths.activity)
        autoWatchNotice(result as HubSpotPushOutExtra, {
          id: companyId,
          name: companyName,
        })
      },
      onError: (error) => toast.error(hubspotError(error)),
    },
  })

  if (!status.data?.enabled) return null

  const label = syncedAt ? hubspotCopy.update : hubspotCopy.send
  const button = (
    <Button
      variant="outline"
      disabled={!scored || push.isPending}
      aria-live="polite"
      onClick={() =>
        push.mutate({
          companyId,
          data: serviceId ? { service_id: serviceId } : {},
        })
      }
    >
      {push.isPending ? (
        <CircleNotchIcon className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <span
          aria-hidden="true"
          className="rounded bg-[#ff7a59] px-1 text-[10px] leading-4 font-bold text-white"
        >
          HS
        </span>
      )}
      {push.isPending ? hubspotCopy.sending : label}
    </Button>
  )

  return (
    <span className="flex items-center gap-2">
      {syncedAt ? (
        <span className="text-xs whitespace-nowrap text-muted-foreground">
          {syncedLabel(syncedAt)}
        </span>
      ) : null}
      {scored ? (
        button
      ) : (
        <Tooltip>
          <TooltipTrigger
            render={<span tabIndex={0} className="inline-flex rounded-md" />}
          >
            {button}
          </TooltipTrigger>
          <TooltipContent>{hubspotCopy.analyzeFirst}</TooltipContent>
        </Tooltip>
      )}
    </span>
  )
}
