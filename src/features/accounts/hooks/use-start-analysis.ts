import { useQueryClient } from "@tanstack/react-query"
import { useCallback } from "react"

import { apiPaths, invalidateApi } from "@/api/cache"
import { useCreateRun } from "@/api/generated/runs/runs"
import { useCurrentService, withService } from "@/hooks/use-current-service"

/**
 * `POST /runs` for the given companies on the selected service. Resolves to null on failure (already
 * toasted). `runPath` is the Leads list showing only that run's rows, running ones first.
 */
export function useStartAnalysis() {
  const queryClient = useQueryClient()
  const { serviceId } = useCurrentService()
  const { mutateAsync, isPending } = useCreateRun({
    mutation: {
      onSuccess: () =>
        invalidateApi(queryClient, apiPaths.runs, apiPaths.leads),
    },
  })

  const start = useCallback(
    (companyIds: string[]) =>
      mutateAsync({
        data: {
          kind: "analyze",
          company_ids: companyIds,
          service_ids: serviceId ? [serviceId] : [],
        },
      }).catch(() => null),
    [mutateAsync, serviceId]
  )
  const runPath = useCallback(
    (runId: string) => withService(`/leads?run=${runId}`, serviceId),
    [serviceId]
  )

  return { start, runPath, isPending }
}
