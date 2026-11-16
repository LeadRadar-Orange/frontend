/**
 * Trends (backend core/modules/leads/trends.py): signal categories folded into the kinds a salesperson
 * scans for, per company and service, plus job postings of the last 30 days and the leads summary.
 */
import type {
  LeadsSummary,
  Strength,
  TrendCount,
  TrendKind,
  TrendOut,
} from "@/api/generated/model"

import type { DbState, SignalRecord } from "../types"

const DAY_MS = 86_400_000

const CATEGORY_TO_KIND: Record<string, TrendKind> = {
  hiring: "hiring",
  distress: "distress", // or "layoffs" when the evidence talks about job cuts
  cost_efficiency: "cost_cutting",
  incident: "cyber_incident",
  leadership_change: "leadership_change",
  expansion: "growth",
  investment: "growth",
  ai_automation: "ai_automation",
  digital_transformation: "ai_automation",
  compliance: "compliance",
}

const LAYOFF_RE = /layoff|job cut|stellenabbau|redundanc/i

const STRENGTH_RANK: Record<Strength, number> = {
  weak: 1,
  moderate: 2,
  strong: 3,
}
const RANK_STRENGTH: Record<number, Strength> = {
  1: "weak",
  2: "moderate",
  3: "strong",
}

export function strengthRank(strength: string | null | undefined): number {
  return strength ? (STRENGTH_RANK[strength as Strength] ?? 0) : 0
}

/** Kind of one signal or event, null when the category carries no trend (tech stack, partners…). */
export function trendKind(
  category: string | null | undefined,
  summary?: string | null,
  quote?: string | null
): TrendKind | null {
  if (!category) return null
  const kind = CATEGORY_TO_KIND[category] ?? null
  if (kind === "distress" && LAYOFF_RE.test(`${summary ?? ""} ${quote ?? ""}`))
    return "layoffs"
  return kind
}

function activeQuestionIds(state: DbState, serviceId?: string) {
  return new Set(
    state.questions
      .filter(
        (q) =>
          q.is_active && (serviceId === undefined || q.service_id === serviceId)
      )
      .map((q) => q.id)
  )
}

function signalDate(s: SignalRecord) {
  return s.event_date ?? (s.published_at ?? s.detected_at).slice(0, 10)
}

/** Active signals of active questions, optionally of one company and service. */
export function activeSignals(
  state: DbState,
  filter: { companyId?: string; serviceId?: string } = {}
) {
  const active = activeQuestionIds(state, filter.serviceId)
  return state.signals.filter(
    (s) =>
      s.status === "active" &&
      active.has(s.question_id) &&
      (filter.companyId === undefined || s.company_id === filter.companyId) &&
      (filter.serviceId === undefined || s.service_id === filter.serviceId)
  )
}

/** Trends of one company for one service, most evidence first (`trends_from_rows`). */
export function trendsOf(
  state: DbState,
  companyId: string,
  serviceId: string
): TrendOut[] {
  const groups = new Map<
    TrendKind,
    { keys: Set<string>; latest: string | null; rank: number }
  >()
  for (const s of activeSignals(state, { companyId, serviceId })) {
    const kind = trendKind(s.category, s.summary, s.quote)
    if (!kind) continue
    const group = groups.get(kind) ?? { keys: new Set(), latest: null, rank: 0 }
    group.keys.add(s.evidence_key || s.id)
    const date = signalDate(s)
    if (!group.latest || date > group.latest) group.latest = date
    group.rank = Math.max(group.rank, strengthRank(s.strength))
    groups.set(kind, group)
  }
  return [...groups.entries()]
    .map(([kind, g]) => ({
      kind,
      count: g.keys.size,
      latest_at: g.latest,
      strength: RANK_STRENGTH[g.rank] ?? null,
    }))
    .sort((a, b) => b.count - a.count || a.kind.localeCompare(b.kind))
}

/** Job postings of the company published in the last 30 days; null when none were ever collected. */
export function jobsOpen(state: DbState, companyId: string, now = new Date()) {
  const jobs = state.documents.filter(
    (d) => d.company_id === companyId && d.source_type === "jobs"
  )
  if (!jobs.length) return null
  const cutoff = now.getTime() - 30 * DAY_MS
  return jobs.filter(
    (d) => d.published_at && Date.parse(d.published_at) >= cutoff
  ).length
}

/** Does the lead have an active signal of one of `kinds` at `minStrength` or hotter? */
export function hasTrend(
  state: DbState,
  companyId: string,
  serviceId: string,
  kinds: string[],
  minStrength: string | null
) {
  const floor = strengthRank(minStrength)
  return activeSignals(state, { companyId, serviceId }).some((s) => {
    const kind = trendKind(s.category, s.summary, s.quote)
    if (!kind) return false
    if (kinds.length && !kinds.includes(kind)) return false
    return strengthRank(s.strength) >= floor
  })
}

/** GET /leads/summary: tiers, signals of the last 7 days and trends of one service (or all). */
export function leadsSummary(
  state: DbState,
  serviceId: string | null,
  watched: number,
  now = new Date()
): LeadsSummary {
  const byTier = { hot: 0, warm: 0, cold: 0, disqualified: 0 }
  let total = 0
  for (const score of state.scores) {
    if (!score.is_current) continue
    if (serviceId && score.service_id !== serviceId) continue
    total += 1
    byTier[score.tier] += 1
  }
  const cutoff = now.getTime() - 7 * DAY_MS
  const counts = new Map<TrendKind, Set<string>>()
  let fresh = 0
  for (const s of activeSignals(state, serviceId ? { serviceId } : {})) {
    const kind = trendKind(s.category, s.summary, s.quote)
    if (Date.parse(s.detected_at) >= cutoff) fresh += 1
    if (!kind) continue
    const keys = counts.get(kind) ?? new Set<string>()
    keys.add(s.evidence_key || s.id)
    counts.set(kind, keys)
  }
  const trendsTop: TrendCount[] = [...counts.entries()]
    .map(([kind, keys]) => ({ kind, count: keys.size }))
    .sort((a, b) => b.count - a.count || a.kind.localeCompare(b.kind))
  return {
    total,
    by_tier: byTier,
    new_signals_7d: fresh,
    watched,
    trends_top: trendsTop,
  }
}
