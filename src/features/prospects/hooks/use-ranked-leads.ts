import { keepPreviousData } from "@tanstack/react-query"
import { useEffect } from "react"

import { useListLeads } from "@/api/generated/leads/leads"
import { useLastRunIds } from "@/features/prospects/hooks/use-last-run-ids"
import {
  analyzingFirst,
  leadFilterParams,
  PAGE_SIZE,
  pollInterval,
  type ProspectFilters,
} from "@/features/prospects/lib/params"

export function useRankedLeads(
  serviceId: string,
  filters: ProspectFilters,
  setPage: (page: number, replace: boolean) => void
) {
  const lastRuns = useLastRunIds(filters.from.kind === "last")
  const filterParams = leadFilterParams(serviceId, filters, lastRuns.ids)
  const leads = useListLeads(
    { ...filterParams, page: filters.page, page_size: PAGE_SIZE },
    {
      query: {
        enabled: !lastRuns.isPending,
        placeholderData: keepPreviousData,
        staleTime: 30_000,
        refetchInterval: (query) => pollInterval(query.state.data?.items),
      },
    }
  )

  const page = leads.data
  const pageCount = Math.max(1, Math.ceil((page?.total ?? 0) / PAGE_SIZE))
  const settled = !!page && !leads.isPlaceholderData
  useEffect(() => {
    if (settled && filters.page > pageCount) setPage(pageCount, true)
  }, [settled, filters.page, pageCount, setPage])

  return {
    leads,
    filterParams,
    pageCount,
    // The previous response stays visible while the requested page loads.
    firstRank: page ? (page.page - 1) * page.page_size + 1 : 1,
    rows: page ? analyzingFirst(page.items) : [],
    empty: settled && page.total === 0,
  }
}
