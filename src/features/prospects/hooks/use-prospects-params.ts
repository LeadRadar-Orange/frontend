import { useCallback, useMemo } from "react"
import { useSearchParams } from "react-router"

import type { AnalyzedWithin } from "@/api/extra"
import type { Strength, Tier, TrendKind } from "@/api/generated/model"
import {
  DEFAULT_SORT,
  readFilters,
  type FromAnalysis,
  type SortOption,
} from "@/features/prospects/lib/params"

type ParamKey =
  | "tier"
  | "q"
  | "country"
  | "industry"
  | "trend"
  | "temp"
  | "new"
  | "watched"
  | "min"
  | "run"
  | "runs"
  | "within"
  | "sort"
  | "page"
  | "selected"
  | "filters"
type Patch = Partial<Record<ParamKey, string | null>>

const fromPatch = (from: FromAnalysis): Patch => ({
  run: from.kind === "run" ? from.runId : null,
  runs: from.kind === "last" ? String(from.count) : null,
  within: from.kind === "within" ? from.within : null,
})

/**
 * Leads keeps every filter, the sort and the page in the URL so a view can be shared.
 * Any filter or sort change goes back to page 1.
 */
export function useProspectsParams() {
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params), [params])
  // `?filters=1` (from the old New search address) opens the Filters dropdown once.
  const filtersRequested = params.get("filters") === "1"

  const update = useCallback(
    (
      patch: Patch,
      {
        replace = false,
        resetPage = true,
      }: { replace?: boolean; resetPage?: boolean } = {}
    ) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          for (const [key, value] of Object.entries(patch)) {
            if (value) next.set(key, value)
            else next.delete(key)
          }
          if (resetPage && !("page" in patch)) next.delete("page")
          return next
        },
        { replace }
      )
    },
    [setParams]
  )

  const actions = useMemo(
    () => ({
      setTier: (tier: Tier | null) => update({ tier }),
      setQuery: (q: string) => update({ q }, { replace: true }),
      setCountries: (codes: string[]) =>
        update({ country: codes.join(",") }, { replace: true }),
      setIndustries: (ids: string[]) =>
        update({ industry: ids.join(",") }, { replace: true }),
      setOnlyNew: (onlyNew: boolean) => update({ new: onlyNew ? "1" : null }),
      setWatched: (watched: boolean) =>
        update({ watched: watched ? "1" : null }),
      setTrends: (trends: TrendKind[]) =>
        update({ trend: trends.join(",") || null }),
      setTemperature: (temperature: Strength | null) =>
        update({ temp: temperature }),
      setMinPriority: (min: number) =>
        update({ min: min ? String(min) : null }, { replace: true }),
      setFrom: (from: FromAnalysis) => update(fromPatch(from)),
      setRun: (runId: string) =>
        update({ ...fromPatch({ kind: "run", runId }), tier: null }),
      setWithin: (within: AnalyzedWithin | null) =>
        update(
          fromPatch(within ? { kind: "within", within } : { kind: "none" })
        ),
      setSort: (sort: SortOption) =>
        update({ sort: sort === DEFAULT_SORT ? null : sort }),
      setPage: (page: number, replace = false) =>
        update({ page: page > 1 ? String(page) : null }, { replace }),
      setSelected: (companyId: string) =>
        update({ selected: companyId }, { replace: true, resetPage: false }),
      clearFiltersFlag: () =>
        update({ filters: null }, { replace: true, resetPage: false }),
      clearFilters: ({ includeTier = false }: { includeTier?: boolean } = {}) =>
        update({
          q: null,
          country: null,
          industry: null,
          trend: null,
          temp: null,
          new: null,
          watched: null,
          min: null,
          run: null,
          runs: null,
          within: null,
          ...(includeTier ? { tier: null } : {}),
        }),
    }),
    [update]
  )

  return { params, filters, filtersRequested, ...actions }
}
