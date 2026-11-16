import { useCallback, useMemo } from "react"
import { useSearchParams } from "react-router"

import type { CompanyOriginExtra, ListCompaniesExtraParams } from "@/api/extra"
import {
  leadStatusOptions,
  originLabels,
  withinOptions,
  type LeadStatusFilter,
  type Within,
} from "@/features/accounts/copy"
import {
  isLeadStatusSort,
  readCompanySort,
  type CompanySort,
} from "@/features/accounts/lib/sort"

// Own keys only: `in` would accept "toString" and crash a select.
const oneOf = <T extends string>(
  options: Record<T, unknown>,
  value: string | null
): T | null =>
  value !== null && Object.hasOwn(options, value) ? (value as T) : null

const csv = (value: string | null) =>
  value
    ? value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : []

export type AccountsFilters = {
  q: string
  lead: LeadStatusFilter | null
  within: Within | null
  countries: string[]
  industries: string[]
  origin: CompanyOriginExtra | null
  /** null keeps the API default: newest companies first (when they were added). */
  sort: CompanySort | null
  page: number
}

export function readAccountsFilters(params: URLSearchParams): AccountsFilters {
  return {
    q: params.get("q") ?? "",
    lead: oneOf(leadStatusOptions, params.get("lead")),
    within: oneOf(withinOptions, params.get("within")),
    countries: csv(params.get("country")),
    industries: csv(params.get("industry")),
    origin: oneOf(originLabels, params.get("origin")),
    sort: readCompanySort(params.get("sort")),
    page: Math.max(1, Number.parseInt(params.get("page") ?? "", 10) || 1),
  }
}

export function hasAccountsRefinements(filters: AccountsFilters) {
  return Boolean(
    filters.lead ||
    filters.within ||
    filters.countries.length ||
    filters.industries.length ||
    filters.origin
  )
}

const withinDays: Record<Within, number> = { today: 1, week: 7, month: 30 }

/** GET /companies params for the filters (backend accounts/router.py list_companies). */
export function accountsListParams(
  filters: AccountsFilters,
  serviceId: string | undefined,
  staleDays: number
): Omit<ListCompaniesExtraParams, "page" | "page_size"> {
  return {
    ...(filters.q ? { q: filters.q } : {}),
    ...(serviceId ? { service_id: serviceId } : {}),
    stale_days: staleDays,
    ...(filters.lead === "never"
      ? { never_analyzed: true }
      : filters.lead
        ? { lead_state: filters.lead }
        : {}),
    ...(filters.within
      ? { analyzed_within_days: withinDays[filters.within] }
      : {}),
    ...(filters.countries.length ? { country: filters.countries } : {}),
    ...(filters.industries.length ? { industry: filters.industries } : {}),
    ...(filters.origin ? { origin: [filters.origin] } : {}),
    // Lead status is ordered in the browser: the API accepts only name, employees and last analyzed.
    ...(filters.sort && !isLeadStatusSort(filters.sort)
      ? { sort: filters.sort }
      : {}),
  }
}

/**
 * `?q=&lead=&within=&country=&industry=&origin=&sort=&page=&find=1` — other params (e.g. `service`) are kept.
 * No `sort` means newest first, the order the list has always used.
 * The old `?tracked=` (Monitoring) is ignored: Watch replaced it.
 */
export function useAccountsParams() {
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readAccountsFilters(params), [params])
  const findRequested = params.get("find") === "1"

  const update = useCallback(
    (changes: Record<string, string | null>, replace = false) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value)
            else next.delete(key)
          }
          return next
        },
        { replace }
      ),
    [setParams]
  )

  const actions = useMemo(
    () => ({
      setQuery: (value: string) => update({ q: value, page: null }, true),
      setLead: (value: LeadStatusFilter | null) =>
        update({ lead: value, page: null }),
      setWithin: (value: Within | null) =>
        update({ within: value, page: null }),
      setCountries: (codes: string[]) =>
        update({ country: codes.join(",") || null, page: null }, true),
      setIndustries: (ids: string[]) =>
        update({ industry: ids.join(",") || null, page: null }, true),
      setOrigin: (value: CompanyOriginExtra | null) =>
        update({ origin: value, page: null }),
      setSort: (value: CompanySort | null) =>
        update({ sort: value, page: null }),
      setPage: (value: number) =>
        update({ page: value > 1 ? String(value) : null }),
      setFind: (open: boolean) => update({ find: open ? "1" : null }, true),
      clearFilters: () =>
        update({
          lead: null,
          within: null,
          country: null,
          industry: null,
          origin: null,
          tracked: null,
          page: null,
        }),
    }),
    [update]
  )

  return { filters, findRequested, ...actions }
}
