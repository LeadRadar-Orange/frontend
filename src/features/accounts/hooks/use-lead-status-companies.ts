import { useQuery } from "@tanstack/react-query"

import { isCompanyAnalyzing } from "@/api/extra"
import {
  getListCompaniesQueryKey,
  listCompanies,
} from "@/api/generated/accounts/accounts"
import type { ListCompaniesParams } from "@/api/generated/model"

const FETCH_SIZE = 100

/**
 * Every company matching the filters, so lead status can be ordered across pages.
 * The list API does not accept that sort.
 */
export function useLeadStatusCompanies(
  params: Omit<ListCompaniesParams, "page" | "page_size">,
  enabled: boolean
) {
  return useQuery({
    queryKey: [...getListCompaniesQueryKey(params), "lead-status"],
    enabled,
    queryFn: async ({ signal }) => {
      const first = await listCompanies(
        { ...params, page: 1, page_size: FETCH_SIZE },
        { signal }
      )
      const pages = Math.ceil(first.total / FETCH_SIZE)
      const rest = await Promise.all(
        Array.from({ length: Math.max(0, pages - 1) }, (_, index) =>
          listCompanies(
            { ...params, page: index + 2, page_size: FETCH_SIZE },
            { signal }
          )
        )
      )
      return [first, ...rest].flatMap((page) => page.items)
    },
    refetchInterval: (query) =>
      query.state.data?.some(isCompanyAnalyzing) ? 5_000 : false,
  })
}
