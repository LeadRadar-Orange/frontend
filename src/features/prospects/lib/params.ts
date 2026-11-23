import type {
  ListLeadsParams,
  Strength,
  Tier,
  TrendKind,
} from "@/api/generated/model"
import { isAnalyzing, type AnalyzedWithin, type LeadRow } from "@/api/extra"
import { readSearch, type LeadSearch } from "@/lib/lead-search"

export const PAGE_SIZE = 50
/** Rows still being analyzed refresh the list this often; polling stops once none is left. */
export const POLL_MS = 5_000
export const MAX_LAST_ANALYSES = 10

const sortOptions = [
  "priority:desc",
  "priority:asc",
  "name:asc",
  "name:desc",
  "signals_count:desc",
  "signals_count:asc",
] as const
export type SortOption = (typeof sortOptions)[number]
export type SortField = "priority" | "name" | "signals_count"
export const DEFAULT_SORT: SortOption = "priority:desc"

export const sortFieldLabels: Record<SortField, string> = {
  priority: "priority",
  name: "name",
  signals_count: "signal count",
}

/** "From analysis": one run (`?run=`), the last N runs (`?runs=N`) or a time window (`?within=`). */
export type FromAnalysis =
  | { kind: "none" }
  | { kind: "run"; runId: string }
  | { kind: "last"; count: number }
  | { kind: "within"; within: AnalyzedWithin }

/** The lead search (shared with the auto-signal editor) plus what only the list has. */
export type ProspectFilters = Omit<LeadSearch, "serviceId"> & {
  tier: Tier | null
  trends: TrendKind[]
  temperature: Strength | null
  minPriority: number
  from: FromAnalysis
  sort: SortOption
  page: number
}

function readAnalysis(params: URLSearchParams): FromAnalysis {
  const runId = params.get("run")
  if (runId) return { kind: "run", runId }
  const count = Number(params.get("runs"))
  if (Number.isInteger(count) && count >= 1)
    return { kind: "last", count: Math.min(count, MAX_LAST_ANALYSES) }
  const within = params.get("within")
  if (within === "today" || within === "week") return { kind: "within", within }
  return { kind: "none" }
}

export function readFilters(params: URLSearchParams): ProspectFilters {
  const { serviceId: _service, ...search } = readSearch(params)
  const sort = params.get("sort")
  const min = Number(params.get("min"))
  const page = Number(params.get("page"))
  return {
    ...search,
    minPriority: Number.isFinite(min)
      ? Math.min(100, Math.max(0, Math.round(min / 5) * 5))
      : 0,
    from: readAnalysis(params),
    sort: sortOptions.find((item) => item === sort) ?? DEFAULT_SORT,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

/** Filters that narrow the list besides the status cards (the tier has its own control). */
export function hasRefinements(filters: ProspectFilters) {
  return Boolean(
    filters.q ||
    filters.countries.length ||
    filters.industries.length ||
    filters.trends.length ||
    filters.temperature ||
    filters.onlyNew ||
    filters.watched ||
    filters.minPriority ||
    filters.from.kind !== "none"
  )
}

export function splitSort(sort: SortOption) {
  const [field, direction] = sort.split(":") as [SortField, "asc" | "desc"]
  return { field, direction }
}

/**
 * Filters and sort shared by GET /leads and the CSV export (backend leads/router.py lead_filters).
 * `lastRunIds` are the ids of the newest analyses, for "From analysis: last N".
 */
export function leadFilterParams(
  serviceId: string,
  filters: ProspectFilters,
  lastRunIds: string[] = []
): Omit<ListLeadsParams, "page" | "page_size"> {
  const params: Omit<ListLeadsParams, "page" | "page_size"> = {
    service_id: serviceId,
  }
  const q = filters.q.trim()
  if (filters.tier) params.tier = [filters.tier]
  if (filters.countries.length) params.country = filters.countries
  if (filters.industries.length) params.industry = filters.industries
  if (filters.onlyNew) params.has_new = true
  if (filters.trends.length) params.trend = filters.trends
  if (filters.temperature) params.trend_min_strength = filters.temperature
  if (filters.watched) params.watched = true
  if (filters.minPriority && filters.tier !== "disqualified")
    params.min_priority = filters.minPriority

  if (q) params.q = q
  const { from } = filters
  if (from.kind === "run") params.run_id = from.runId
  if (from.kind === "last") params.run_ids = lastRunIds.slice(0, from.count)
  if (from.kind === "within") params.analyzed_within = from.within
  params.sort = filters.sort
  return params
}

/** Rows whose analysis is still running come first, whatever the sort. */
export function analyzingFirst<T extends Pick<LeadRow, "analysis_status">>(
  rows: T[]
): T[] {
  const analyzing: T[] = []
  const remaining: T[] = []
  for (const row of rows) {
    if (isAnalyzing(row)) analyzing.push(row)
    else remaining.push(row)
  }
  return analyzing.concat(remaining)
}

/** How often to refetch: every 5 s while any row is still being analyzed, otherwise not at all. */
export function pollInterval(
  rows: Pick<LeadRow, "analysis_status">[] | undefined
): number | false {
  return rows?.some(isAnalyzing) ? POLL_MS : false
}
