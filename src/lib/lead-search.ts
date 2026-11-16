/**
 * A lead search: what the salesperson is looking for, kept in the /leads URL so it can be shared, turned
 * into an auto signal and remembered as a recent search. Home, New search and the Leads list all read and
 * write the same parameters.
 */
import type { Strength, Tier, TrendKind } from "@/api/generated/model"
import {
  temperatureLabels,
  tierOrder,
  trendLabels,
  trendOrder,
} from "@/lib/labels"
import { readStorage, writeStorage } from "@/lib/storage"

export type LeadSearch = {
  serviceId?: string
  /** What should be happening at the company (any of them). */
  trends: TrendKind[]
  /** How strong those signals must be at least: moderate = medium or hotter, strong = hot only. */
  temperature: Strength | null
  countries: string[]
  industries: string[]
  tier: Tier | null
  onlyNew: boolean
  watched: boolean
  q: string
}

export const emptySearch: LeadSearch = {
  trends: [],
  temperature: null,
  countries: [],
  industries: [],
  tier: null,
  onlyNew: false,
  watched: false,
  q: "",
}

const csv = (value: string | null) =>
  value
    ? value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : []

const strengths: Strength[] = ["weak", "moderate", "strong"]

/** The search part of a /leads URL (the list adds sort, page and min priority). */
export function readSearch(params: URLSearchParams): LeadSearch {
  const tier = params.get("tier")
  const temperature = params.get("temp")
  return {
    serviceId: params.get("service") ?? undefined,
    trends: trendOrder.filter((kind) =>
      csv(params.get("trend")).includes(kind)
    ),
    temperature: strengths.find((item) => item === temperature) ?? null,
    countries: csv(params.get("country")),
    industries: csv(params.get("industry")),
    tier: tierOrder.find((item) => item === tier) ?? null,
    onlyNew: params.get("new") === "1",
    watched: params.get("watched") === "1",
    q: params.get("q") ?? "",
  }
}

export function searchParams(search: Partial<LeadSearch>): URLSearchParams {
  const params = new URLSearchParams()
  if (search.serviceId) params.set("service", search.serviceId)
  if (search.tier) params.set("tier", search.tier)
  if (search.trends?.length) params.set("trend", search.trends.join(","))
  if (search.temperature) params.set("temp", search.temperature)
  if (search.countries?.length)
    params.set("country", search.countries.join(","))
  if (search.industries?.length)
    params.set("industry", search.industries.join(","))
  if (search.onlyNew) params.set("new", "1")
  if (search.watched) params.set("watched", "1")
  if (search.q?.trim()) params.set("q", search.q.trim())
  return params
}

export function leadsHref(search: Partial<LeadSearch>) {
  const query = searchParams(search).toString()
  return query ? `/leads?${query}` : "/leads"
}

export function isEmptySearch(search: LeadSearch) {
  return (
    !search.trends.length &&
    !search.temperature &&
    !search.countries.length &&
    !search.industries.length &&
    !search.tier &&
    !search.onlyNew &&
    !search.watched &&
    !search.q.trim()
  )
}

function list(items: string[], joiner = "or") {
  if (items.length <= 1) return items.join("")
  return `${items.slice(0, -1).join(", ")} ${joiner} ${items.at(-1)}`
}

const temperaturePhrase: Record<Strength, string> = {
  weak: "any strength",
  moderate: `${temperatureLabels.moderate} or hotter`,
  strong: `${temperatureLabels.strong} only`,
}

/** The parts of the sentence "why am I seeing this list", in reading order. */
export function describeSearch(
  search: LeadSearch,
  names: {
    country: (code: string) => string
    industry: (id: string) => string
  }
): string[] {
  const parts: string[] = []
  if (search.tier)
    parts.push(`${search.tier[0].toUpperCase()}${search.tier.slice(1)} leads`)
  if (search.trends.length) {
    const kinds = list(search.trends.map((kind) => trendLabels[kind]))
    parts.push(
      search.temperature
        ? `${kinds} (${temperaturePhrase[search.temperature]})`
        : kinds
    )
  } else if (search.temperature) {
    parts.push(`signals: ${temperaturePhrase[search.temperature]}`)
  }
  if (search.countries.length)
    parts.push(
      search.countries.length > 4
        ? `${search.countries.length} countries`
        : list(search.countries.map(names.country))
    )
  if (search.industries.length)
    parts.push(
      search.industries.length > 3
        ? `${search.industries.length} industries`
        : list(search.industries.map(names.industry))
    )
  if (search.onlyNew) parts.push("new signals this week")
  if (search.watched) parts.push("companies you watch")
  if (search.q.trim()) parts.push(`name contains “${search.q.trim()}”`)
  return parts
}

/** A short name for an auto signal made from a search: "Hiring or Layoffs · Germany · Logistics". */
export function searchName(
  search: LeadSearch,
  names: { country: (code: string) => string; industry: (id: string) => string }
) {
  const parts = describeSearch({ ...search, q: "" }, names)
  return parts.length ? parts.join(" · ").slice(0, 200) : "All new signals"
}

// --- recent searches (per browser; a convenience only) ----------------------------------------------

const RECENT_LIMIT = 5
const recentKey = (userId: string) => `lr:recent-searches:${userId}`

export function readRecentSearches(userId: string): string[] {
  try {
    const value: unknown = JSON.parse(readStorage(recentKey(userId)) ?? "[]")
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : []
  } catch {
    return []
  }
}

/** Remembers the query string of a search (without page and sort), newest first. */
export function rememberSearch(userId: string, search: LeadSearch) {
  if (isEmptySearch(search)) return
  const query = searchParams(search).toString()
  const next = [query, ...readRecentSearches(userId).filter((q) => q !== query)]
  writeStorage(recentKey(userId), JSON.stringify(next.slice(0, RECENT_LIMIT)))
}
