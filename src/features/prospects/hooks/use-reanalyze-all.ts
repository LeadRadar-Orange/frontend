import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { apiPaths, invalidateApi } from "@/api/cache"
import { listLeads } from "@/api/generated/leads/leads"
import { createRun } from "@/api/generated/runs/runs"
import { analyzeCopy } from "@/features/prospects/copy"

const PAGE = 100
/** POST /runs takes 1..500 company ids (backend runs/schemas.py). */
const MAX_RUN_COMPANIES = 500

/** Every company that is a lead for the service, newest analysis first is irrelevant: best first, capped at 500. */
async function leadCompanyIds(serviceId: string) {
  const ids: string[] = []
  for (let page = 1; ids.length < MAX_RUN_COMPANIES; page += 1) {
    const result = await listLeads({
      service_id: serviceId,
      page,
      page_size: PAGE,
      sort: "priority:desc",
    })
    ids.push(...result.items.map((lead) => lead.company.id))
    if (page * PAGE >= result.total) break
  }
  return [...new Set(ids)].slice(0, MAX_RUN_COMPANIES)
}

/** "Re-analyze all leads": one run over every lead of the service. Resolves to the run. */
export function useReanalyzeAll(
  serviceId: string,
  onStarted: (runId: string) => void
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const ids = await leadCompanyIds(serviceId)
      if (!ids.length) return null
      return createRun({
        kind: "analyze",
        mode: "incremental",
        company_ids: ids,
        service_ids: [serviceId],
      })
    },
    onSuccess: (run) => {
      if (!run) {
        toast(analyzeCopy.nothingToAnalyze)
        return
      }
      toast.success(analyzeCopy.started(run.params.company_ids.length))
      void invalidateApi(queryClient, apiPaths.runs, apiPaths.leads)
      onStarted(run.id)
    },
  })
}
