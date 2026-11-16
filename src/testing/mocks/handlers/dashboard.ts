/**
 * `GET /dashboard?service_id=&period=today|week|month` (backend: being added in parallel). Everything is
 * counted from the mock db since the start of the period: companies analyzed, runs, leads by tier, signals,
 * notifications, HubSpot pushes, outreach drafts, LLM usage, the recent runs and a per-day series.
 */
import { db } from "../db"
import { isActiveRun } from "../engine/run-state"
import { fail, json, queryUuid, route } from "./http"
import { runOut, type RunOutExtra } from "./runs"

type Period = "today" | "week" | "month"

const PERIODS: Period[] = ["today", "week", "month"]
const DAY_MS = 86_400_000

export interface DashboardOut {
  period: Period
  since: string
  companies_total: number
  companies_analyzed: number
  runs: { total: number; succeeded: number; failed: number; running: number }
  leads: {
    hot: number
    warm: number
    cold: number
    disqualified: number
    new_hot: number
  }
  signals_found: number
  notifications_sent: number
  hubspot_pushed: number
  outreach_drafts: number
  llm: { calls: number; cache_hits: number; rate_limited: number }
  recent_runs: RunOutExtra[]
  daily: { date: string; analyzed: number; signals: number; hot: number }[]
}

const startOfDay = (ms: number) => {
  const date = new Date(ms)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

const dayKey = (ms: number) => {
  const date = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const at = (iso: string | null | undefined) =>
  iso ? new Date(iso).getTime() : 0

export function dashboard(
  serviceId: string | null,
  period: Period,
  userId: string,
  now = Date.now()
): DashboardOut {
  const days = period === "today" ? 1 : period === "week" ? 7 : 30
  const since = startOfDay(now - (days - 1) * DAY_MS)
  const forService = <T extends { service_id?: string | null }>(row: T) =>
    !serviceId || !row.service_id || row.service_id === serviceId

  const runs = db.runs.filter((run) => at(run.created_at) >= since)
  const current = db.scores.filter(
    (score) =>
      score.is_current && (!serviceId || score.service_id === serviceId)
  )
  const previousTier = (companyId: string, serviceIdOfScore: string) =>
    db.scores
      .filter(
        (score) =>
          !score.is_current &&
          score.company_id === companyId &&
          score.service_id === serviceIdOfScore
      )
      .sort((a, b) => b.computed_at.localeCompare(a.computed_at))[0]?.tier
  const newHot = current.filter(
    (score) =>
      score.tier === "hot" &&
      at(score.computed_at) >= since &&
      previousTier(score.company_id, score.service_id) !== "hot"
  )
  const signals = db.signals.filter(
    (signal) =>
      signal.status === "active" &&
      at(signal.detected_at) >= since &&
      forService(signal)
  )
  const tierEvents = db.events.filter(
    (event) =>
      event.type === "lead.tier_changed" &&
      at(event.created_at) >= since &&
      event.payload.tier_after === "hot" &&
      forService(event.payload)
  )

  const daily = Array.from({ length: days }, (_, index) => {
    const dayStart = since + index * DAY_MS
    const inDay = (ms: number) => ms >= dayStart && ms < dayStart + DAY_MS
    return {
      date: dayKey(dayStart),
      analyzed: db.companies.filter((c) => inDay(at(c.last_analyzed_at)))
        .length,
      signals: signals.filter((s) => inDay(at(s.detected_at))).length,
      hot: tierEvents.filter((e) => inDay(at(e.created_at))).length,
    }
  })

  return {
    period,
    since: new Date(since).toISOString().replace("Z", "+00:00"),
    companies_total: db.companies.length,
    companies_analyzed: db.companies.filter(
      (c) => at(c.last_analyzed_at) >= since
    ).length,
    runs: {
      total: runs.length,
      succeeded: runs.filter((run) => run.status === "succeeded").length,
      failed: runs.filter((run) => run.status === "failed").length,
      running: db.runs.filter(isActiveRun).length,
    },
    leads: {
      hot: current.filter((s) => s.tier === "hot").length,
      warm: current.filter((s) => s.tier === "warm").length,
      cold: current.filter((s) => s.tier === "cold").length,
      disqualified: current.filter((s) => s.tier === "disqualified").length,
      new_hot: newHot.length,
    },
    signals_found: signals.length,
    notifications_sent: db.notifications.filter(
      (n) => n.user_id === userId && at(n.created_at) >= since
    ).length,
    hubspot_pushed: db.events.filter(
      (event) => event.type === "crm.pushed" && at(event.created_at) >= since
    ).length,
    outreach_drafts: db.outreachJobs.filter(
      ({ job }) => at(job.created_at) >= since && forService(job)
    ).length,
    llm: {
      calls: db.usage.reduce((sum, m) => sum + m.calls, 0),
      cache_hits: db.usage.reduce((sum, m) => sum + m.cache_hits, 0),
      rate_limited: db.usage.reduce((sum, m) => sum + m.errors, 0),
    },
    recent_runs: [...db.runs]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 10)
      .map(runOut),
    daily,
  }
}

export const dashboardHandlers = [
  route("get", "/dashboard", ({ url, user }) => {
    const period = url.searchParams.get("period") ?? "week"
    if (!PERIODS.includes(period as Period))
      throw fail.validation([
        {
          loc: ["query", "period"],
          msg: "Input should be 'today', 'week' or 'month'",
          type: "literal_error",
        },
      ])
    return json<DashboardOut>(
      dashboard(queryUuid(url, "service_id"), period as Period, user.id)
    )
  }),
]
