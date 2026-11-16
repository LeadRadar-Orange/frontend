/**
 * Leads (backend core/modules/leads/router.py + outreach): ranked list with filters and sort, CSV export,
 * the lead card and async outreach drafts.
 */
import { HttpResponse } from "msw"

import type { OutreachJobOutExtra } from "@/api/extra"

import type {
  CompanyOut,
  LeadCardScore,
  LeadDetail,
  LeadListItem,
  LeadsSummary,
  OutreachGenerateIn,
  OutreachJobOut,
  PaginatedResponseLeadListItem,
  QuestionRef,
  QuestionSignals,
  ScoreHistoryPoint,
  ServiceOut,
  SignalItem,
  SignalQuestionOut,
  SignalVerdict,
} from "@/api/generated/model"

import { nextId } from "../data/ids"
import { isoNow } from "../data/time"
import { db } from "../db"
import { autoWatch, watchedCompanyIds } from "../engine/alerts"
import { hookFor } from "../engine/hook"
import {
  companyRunStage,
  companyRunStatus,
  isActiveRun,
  latestRunFor,
  type AnalysisStatus,
} from "../engine/run-state"
import { activeQuestions, currentScore, signalStats } from "../engine/scoring"
import {
  hasTrend,
  jobsOpen,
  leadsSummary,
  trendKind,
  trendsOf,
} from "../engine/trends"
import { startOutreachJob } from "../sim/outreach"
import type { OutreachRequest, ScoreRecord } from "../types"
import { companyOrThrow } from "./accounts"
import {
  fail,
  json,
  paginate,
  pathUuid,
  queryBool,
  queryMulti,
  queryNumber,
  queryUuid,
  readJson,
  route,
  validateBody,
} from "./http"

const SORT_FIELDS = [
  "priority",
  "fit",
  "intent",
  "risk",
  "name",
  "last_signal_at",
  "signals_count",
]

interface Row {
  /** null while the company's first analysis for the service is still running. */
  score: ScoreRecord | null
  service_id: string
  company: CompanyOut
  signals_count: number
  new_signals_7d: number
  last_signal_at: string | null
  watched: boolean
  analysis_status: AnalysisStatus | null
  run_id: string | null
}

const ANALYZED_WITHIN: Record<string, number> = {
  today: 1,
  week: 7,
  month: 30,
}

const DAY_MS = 86_400_000

/** The run whose state a row reports: the newest run of the company among the requested ones, else overall. */
function rowRun(companyId: string, requested: Set<string> | null) {
  return latestRunFor(db, companyId, requested ?? undefined)
}

const isAnalyzingStatus = (status: AnalysisStatus | null) =>
  status === "queued" || status === "running"

const TREND_KINDS = [
  "hiring",
  "layoffs",
  "cost_cutting",
  "cyber_incident",
  "leadership_change",
  "growth",
  "ai_automation",
  "compliance",
  "distress",
]
const STRENGTHS = ["weak", "moderate", "strong"]

/** The score's Hook (ТЗ B3): the backend writes it after scoring; the mock renders it on read. */
function hookFields(s: ScoreRecord) {
  const company = db.companies.find((c) => c.id === s.company_id)
  return hookFor({
    companyName: company?.name ?? "This company",
    priority: s.priority,
    disqualified: s.disqualified,
    why_now: s.why_now,
    rule_hits: s.rule_hits,
  })
}

export function scoreSummary(s: ScoreRecord) {
  return {
    priority: s.priority,
    tier: s.tier,
    fit: s.fit,
    intent: s.intent,
    risk: s.risk,
    disqualified: s.disqualified,
    ...hookFields(s),
  }
}

/** Filters + sort shared by the list and the CSV export (`lead_filters`, `_leads_query`). */
function leadRows(url: URL, userId: string): Row[] {
  const serviceId = queryUuid(url, "service_id")
  const trends = queryMulti(url, "trend")
  const unknown = trends.filter((t) => !TREND_KINDS.includes(t))
  if (unknown.length)
    throw fail.unprocessable(`Unknown trend kind: ${unknown.join(", ")}`)
  const trendMin = url.searchParams.get("trend_min_strength")
  if (trendMin !== null && !STRENGTHS.includes(trendMin))
    throw fail.validation([
      {
        loc: ["query", "trend_min_strength"],
        msg: "Input should be 'weak', 'moderate' or 'strong'",
        type: "literal_error",
      },
    ])
  const watchedOnly = queryBool(url, "watched")
  const watchedIds = watchedCompanyIds(db, userId)
  const tiers = queryMulti(url, "tier")
  const countries = queryMulti(url, "country").map((c) => c.toUpperCase())
  const industries = queryMulti(url, "industry")
  const minPriority = queryNumber(url, "min_priority")
  const hasNew = queryBool(url, "has_new")
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase()
  const now = new Date()

  // Run filters: `run_id`, repeatable `run_ids`, `analyzed_since`, `analyzed_within=today|week|month`.
  const runId = queryUuid(url, "run_id")
  const runIds = new Set([
    ...queryMulti(url, "run_ids"),
    ...(runId ? [runId] : []),
  ])
  const requestedRuns = runIds.size ? runIds : null
  if (requestedRuns)
    for (const id of requestedRuns)
      if (!db.runs.some((r) => r.id === id))
        throw fail.notFound(`Run ${id} not found`)
  const within = url.searchParams.get("analyzed_within")
  if (within !== null && !(within in ANALYZED_WITHIN))
    throw fail.validation([
      {
        loc: ["query", "analyzed_within"],
        msg: "Input should be 'today', 'week' or 'month'",
        type: "literal_error",
      },
    ])
  const since = url.searchParams.get("analyzed_since")
  const analyzedSinceMs = Math.max(
    since ? new Date(since).getTime() : 0,
    within ? now.getTime() - ANALYZED_WITHIN[within] * DAY_MS : 0
  )

  const companyFilter = (company: CompanyOut) => {
    if (countries.length && !countries.includes(company.country_code ?? ""))
      return false
    if (
      industries.length &&
      !company.industry_ids.some((i) => industries.includes(i))
    )
      return false
    if (
      q &&
      !company.name.toLowerCase().includes(q) &&
      !company.domain.toLowerCase().includes(q)
    )
      return false
    return true
  }

  const rows: Row[] = []
  const seen = new Set<string>()
  for (const score of db.scores) {
    if (!score.is_current) continue
    if (serviceId && score.service_id !== serviceId) continue
    const company = db.companies.find((c) => c.id === score.company_id)
    if (!company) continue
    const run = rowRun(company.id, requestedRuns)
    if (requestedRuns && !run) continue
    const status = run ? companyRunStatus(db, run, company.id) : null
    if (tiers.length && !tiers.includes(score.tier)) continue
    if (!companyFilter(company)) continue
    if (minPriority !== null && score.priority < minPriority) continue
    if (
      analyzedSinceMs &&
      (!company.last_analyzed_at ||
        new Date(company.last_analyzed_at).getTime() < analyzedSinceMs) &&
      !isAnalyzingStatus(status)
    )
      continue
    const watched = watchedIds.has(company.id)
    if (watchedOnly === true && !watched) continue
    if (watchedOnly === false && watched) continue
    if (
      (trends.length || trendMin) &&
      !hasTrend(db, company.id, score.service_id, trends, trendMin)
    )
      continue
    const stats = signalStats(db, company.id, score.service_id, now)
    if (hasNew === true && stats.new_signals_7d === 0) continue
    if (hasNew === false && stats.new_signals_7d > 0) continue
    seen.add(`${company.id}:${score.service_id}`)
    rows.push({
      score,
      service_id: score.service_id,
      company,
      ...stats,
      watched,
      analysis_status: status,
      run_id: run?.id ?? null,
    })
  }

  // Companies still being analyzed (no score yet for the service) show up as rows without a score. Without a
  // run filter that is every active run; with one, the requested runs. Tier and priority filters hide them.
  if (
    !tiers.length &&
    minPriority === null &&
    hasNew !== true &&
    !trends.length
  ) {
    const candidateRuns = requestedRuns
      ? db.runs.filter((r) => requestedRuns.has(r.id))
      : db.runs.filter(isActiveRun)
    for (const run of candidateRuns) {
      const serviceIds = run.params.service_ids.length
        ? run.params.service_ids
        : db.services.filter((s) => s.is_active).map((s) => s.id)
      for (const companyId of run.params.company_ids) {
        const company = db.companies.find((c) => c.id === companyId)
        if (!company || !companyFilter(company)) continue
        const status = companyRunStatus(db, run, companyId)
        if (!isAnalyzingStatus(status)) continue
        const watched = watchedIds.has(company.id)
        if (watchedOnly === true && !watched) continue
        for (const sid of serviceIds) {
          if (serviceId && sid !== serviceId) continue
          if (seen.has(`${companyId}:${sid}`)) continue
          seen.add(`${companyId}:${sid}`)
          rows.push({
            score: null,
            service_id: sid,
            company,
            signals_count: 0,
            new_signals_7d: 0,
            last_signal_at: null,
            watched,
            analysis_status: status,
            run_id: run.id,
          })
        }
      }
    }
  }

  const [rawField, direction = ""] = (
    url.searchParams.get("sort") ?? "priority:desc"
  ).split(":")
  const field = SORT_FIELDS.includes(rawField) ? rawField : "priority"
  const descending =
    field === "name" ? direction === "desc" : direction !== "asc"
  const value = (r: Row): string | number | null => {
    switch (field) {
      case "name":
        return r.company.name.toLowerCase()
      case "last_signal_at":
        return r.last_signal_at
      case "signals_count":
        return r.signals_count
      default:
        return (
          r.score?.[field as "priority" | "fit" | "intent" | "risk"] ?? null
        )
    }
  }
  const cmp = (a: string | number, b: string | number) =>
    a < b ? -1 : a > b ? 1 : 0
  return rows.sort((a, b) => {
    // Rows still being analyzed come first, so the user can watch a run land.
    const analyzing =
      Number(isAnalyzingStatus(b.analysis_status)) -
      Number(isAnalyzingStatus(a.analysis_status))
    if (analyzing) return analyzing
    const va = value(a)
    const vb = value(b)
    if (va === null || vb === null) {
      if (va !== vb) return va === null ? 1 : -1 // NULLS LAST in both directions
    } else {
      const primary = descending ? cmp(vb, va) : cmp(va, vb)
      if (primary) return primary
    }
    return (
      (b.score?.intent ?? 0) - (a.score?.intent ?? 0) ||
      (b.score?.fit ?? 0) - (a.score?.fit ?? 0) ||
      cmp(a.company.name.toLowerCase(), b.company.name.toLowerCase()) ||
      cmp(a.score?.id ?? "", b.score?.id ?? "")
    )
  })
}

/** `LeadListItem` plus the run fields the backend is adding; `score` is null for a row still being analyzed. */
type LeadRowOut = Omit<LeadListItem, "score"> & {
  score: LeadListItem["score"] | null
  analysis_status: AnalysisStatus | null
  run_id: string | null
}

function listItem(r: Row): LeadRowOut {
  return {
    company: { ...r.company, watched: r.watched },
    service_id: r.service_id,
    score: r.score ? scoreSummary(r.score) : null,
    top_reasons: r.score?.why_now ?? [],
    flags: r.score?.flags ?? [],
    signals_count: r.signals_count,
    new_signals_7d: r.new_signals_7d,
    last_signal_at: r.last_signal_at,
    analyzed_at: r.company.last_analyzed_at,
    trends: r.score ? trendsOf(db, r.company.id, r.service_id) : [],
    jobs_open: jobsOpen(db, r.company.id),
    watched: r.watched,
    analysis_status: r.analysis_status,
    analysis_stage:
      r.analysis_status === "running"
        ? companyRunStage(db, r.run_id, r.company.id)
        : null,
    run_id: r.run_id,
  }
}

// --- CSV export (Python csv.writer: minimal quoting, \r\n) ----------------------------------------------

const csvCell = (value: string | number | boolean) => {
  const text =
    typeof value === "boolean" ? (value ? "True" : "False") : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}
const pyFloat = (x: number) => (Number.isInteger(x) ? x.toFixed(1) : String(x))

function exportCsv(rows: Row[]): string {
  const header = [
    "Company Name",
    "Domain",
    "Country",
    "Employees",
    "Tier",
    "Priority",
    "Fit Score",
    "Intent Score",
    "Risk Score",
    "Disqualified",
    "Top Reasons",
    "Last Analyzed",
    "Flags",
    "Signals",
    "New Signals 7d",
    "Last Signal",
  ]
  const lines = [header.map(csvCell).join(",")]
  for (const r of rows) {
    if (!r.score) continue
    lines.push(
      [
        r.company.name,
        r.company.domain,
        r.company.country_code ?? "",
        r.company.employees || "",
        r.score.tier,
        pyFloat(r.score.priority),
        pyFloat(r.score.fit),
        pyFloat(r.score.intent),
        pyFloat(r.score.risk),
        r.score.disqualified,
        r.score.why_now.map((w) => w.text).join("; "),
        r.company.last_analyzed_at ?? "",
        r.score.flags.join("; "),
        r.signals_count,
        r.new_signals_7d,
        r.last_signal_at ?? "",
      ]
        .map(csvCell)
        .join(",")
    )
  }
  return `${lines.join("\r\n")}\r\n`
}

// --- lead card ---------------------------------------------------------------------------------------

/** The requested service, else the one where the company ranks best, else the first active one by slug. */
function resolveService(
  companyId: string,
  serviceId: string | null
): ServiceOut | null {
  if (serviceId) {
    const service = db.services.find((s) => s.id === serviceId)
    if (!service) throw fail.notFound("Service not found")
    return service
  }
  const scored = db.scores
    .filter((s) => s.company_id === companyId && s.is_current)
    .map((s) => ({
      s,
      service: db.services.find((x) => x.id === s.service_id),
    }))
    .filter((x): x is { s: ScoreRecord; service: ServiceOut } =>
      Boolean(x.service)
    )
    .sort(
      (a, b) =>
        Number(b.service.is_active) - Number(a.service.is_active) ||
        b.s.priority - a.s.priority ||
        b.s.intent - a.s.intent ||
        b.s.fit - a.s.fit ||
        a.service.slug.localeCompare(b.service.slug)
    )
  if (scored.length) return scored[0].service
  return (
    [...db.services]
      .filter((s) => s.is_active)
      .sort((a, b) => a.slug.localeCompare(b.slug))[0] ?? null
  )
}

const questionRef = (q: SignalQuestionOut): QuestionRef => ({
  id: q.id,
  key: q.key,
  text: q.text,
  category: q.category,
  polarity: q.polarity,
  weight: q.weight,
})

function cardScore(s: ScoreRecord): LeadCardScore {
  return {
    ...scoreSummary(s),
    fit_details: s.fit_details,
    rule_hits: s.rule_hits,
    flags: s.flags,
    data_gaps: s.data_gaps,
    breakdown: s.breakdown,
    why_now: s.why_now,
    scoring_profile_version: s.scoring_profile_version,
    computed_at: s.computed_at,
  }
}

function leadDetail(
  companyId: string,
  serviceIdParam: string | null,
  userId: string
): LeadDetail {
  const watched = watchedCompanyIds(db, userId).has(companyId)
  const company = { ...companyOrThrow(companyId), watched }
  const jobs = jobsOpen(db, companyId)
  const service = resolveService(companyId, serviceIdParam)
  const sources: Record<string, number> = {}
  for (const d of db.documents)
    if (d.company_id === companyId)
      sources[d.source_type] = (sources[d.source_type] ?? 0) + 1
  if (!service)
    return {
      company,
      service: {},
      score: {},
      signals_by_question: [],
      questions_without_evidence: [],
      my_feedback: null,
      decision_makers: [],
      history: [],
      sources_summary: sources,
      trends: [],
      jobs_open: jobs,
      watched,
    }

  const score = currentScore(db, companyId, service.id)
  const signals = db.signals
    .filter(
      (s) =>
        s.company_id === companyId &&
        s.service_id === service.id &&
        s.status === "active"
    )
    .sort(
      (a, b) =>
        b.confidence - a.confidence ||
        b.detected_at.localeCompare(a.detected_at)
    )

  // my votes by signal id, and by evidence key for older copies (latest vote wins)
  const byId = new Map<string, SignalVerdict>()
  const byKey = new Map<string, SignalVerdict>()
  for (const fb of [...db.feedback].sort((a, b) =>
    a.updated_at.localeCompare(b.updated_at)
  )) {
    if (fb.user_id !== userId || fb.target_type !== "signal") continue
    const sig = db.signals.find((s) => s.id === fb.target_id)
    if (!sig || sig.company_id !== companyId || sig.service_id !== service.id)
      continue
    byId.set(sig.id, fb.verdict as SignalVerdict)
    byKey.set(sig.evidence_key, fb.verdict as SignalVerdict)
  }
  const contributions = new Map(
    (score?.breakdown ?? []).map((c) => [c.question_id, c])
  )
  const groups: QuestionSignals[] = []
  const withoutEvidence: QuestionRef[] = []
  for (const q of activeQuestions(db, service.id)) {
    const list = signals.filter((s) => s.question_id === q.id)
    if (!list.length) {
      withoutEvidence.push(questionRef(q))
      continue
    }
    const c = contributions.get(q.id)
    groups.push({
      question: questionRef(q),
      strength: c?.strength ?? 0,
      points: c?.points ?? 0,
      signals: list.map((s): SignalItem => ({
        id: s.id,
        quote: s.quote,
        summary: s.summary,
        strength: s.strength,
        confidence: s.confidence,
        url: s.url,
        source_name: s.source_name,
        source_type: s.source_type,
        event_date: s.event_date,
        flags: [...s.flags].sort(),
        my_feedback: byId.get(s.id) ?? byKey.get(s.evidence_key) ?? null,
        trend_kind: trendKind(q.category, s.summary, s.quote),
      })),
    })
  }
  groups.sort((a, b) => b.points - a.points)

  const myLead = db.feedback.find(
    (f) =>
      f.user_id === userId &&
      f.target_type === "lead" &&
      f.target_id === companyId &&
      f.service_id === service.id
  )
  const history: ScoreHistoryPoint[] = db.scores
    .filter((s) => s.company_id === companyId && s.service_id === service.id)
    .sort((a, b) => b.computed_at.localeCompare(a.computed_at))
    .slice(0, 10)
    .map((s) => ({
      computed_at: s.computed_at,
      priority: s.priority,
      tier: s.tier,
      is_current: s.is_current,
    }))

  return {
    company,
    service: { id: service.id, name: service.name },
    score: score ? cardScore(score) : {},
    signals_by_question: groups,
    questions_without_evidence: withoutEvidence,
    my_feedback: myLead ? (myLead.verdict as "good_fit" | "bad_fit") : null,
    decision_makers: service.decision_makers.length
      ? service.decision_makers
      : ["CIO", "COO", "Head of Digital Transformation"],
    history: score ? history : [],
    sources_summary: sources,
    trends: trendsOf(db, companyId, service.id),
    jobs_open: jobs,
    watched,
  }
}

// --- outreach ------------------------------------------------------------------------------------------

function outreachService(
  companyId: string,
  requested: string | null | undefined
): string {
  if (requested) {
    if (!db.services.some((s) => s.id === requested.toLowerCase()))
      throw fail.notFound("Service not found")
    return requested.toLowerCase()
  }
  const best = db.scores
    .filter((s) => s.company_id === companyId && s.is_current)
    .sort((a, b) => b.priority - a.priority)[0]
  if (best) return best.service_id
  const active = db.services.find((s) => s.is_active)
  if (!active) throw fail.notFound("No active service configured")
  return active.id
}

export const leadHandlers = [
  route("get", "/leads", ({ url, user }) => {
    const rows = leadRows(url, user.id)
    const page = paginate(rows, url)
    return json<
      Omit<PaginatedResponseLeadListItem, "items"> & { items: LeadRowOut[] }
    >({
      ...page,
      items: page.items.map(listItem),
    })
  }),

  route("get", "/leads/summary", ({ url, user }) =>
    json<LeadsSummary>(
      leadsSummary(
        db,
        queryUuid(url, "service_id"),
        watchedCompanyIds(db, user.id).size
      )
    )
  ),

  route("get", "/leads/export.csv", ({ url, user }) => {
    const csv = exportCsv(leadRows(url, user.id))
    return new HttpResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="leads_export.csv"',
      },
    })
  }),

  route("get", "/leads/:companyId", (ctx) => {
    const companyId = pathUuid(ctx, "companyId")
    const serviceId = queryUuid(ctx.url, "service_id")
    return json<LeadDetail>(leadDetail(companyId, serviceId, ctx.user.id))
  }),

  route("post", "/leads/:companyId/outreach", async (ctx) => {
    const companyId = pathUuid(ctx, "companyId")
    const body = validateBody<OutreachGenerateIn>(await readJson(ctx.request), {
      service_id: { type: "uuid", nullable: true },
      channel: { type: "string" },
      language: { type: "string" },
      tone: { type: "string" },
      sender_name: { type: "string", nullable: true },
      sender_title: { type: "string", nullable: true },
      sender_company: { type: "string" },
    })
    const company = companyOrThrow(companyId)
    const serviceId = outreachService(companyId, body.service_id)
    const request: OutreachRequest = {
      service_id: serviceId,
      channel:
        body.channel === "linkedin_inmail" || body.channel === "call_script"
          ? body.channel
          : "email",
      language: body.language ?? "en",
      tone:
        body.tone === "conversational" || body.tone === "direct"
          ? body.tone
          : "professional",
      sender_name: body.sender_name ?? null,
      sender_title: body.sender_title ?? null,
      sender_company: body.sender_company ?? "LeadRadar",
    }
    const job: OutreachJobOut = {
      id: nextId(db),
      company_id: companyId,
      service_id: serviceId,
      status: "queued",
      draft: null,
      error: null,
      created_at: isoNow(),
      finished_at: null,
      auto_watched: false,
    }
    const record = { job, request }
    db.outreachJobs.push(record)
    startOutreachJob(record)
    const autoWatched = autoWatch(db, ctx.user.id, company)
    return json<OutreachJobOutExtra>({ ...job, auto_watched: autoWatched }, 202)
  }),

  route("get", "/leads/:companyId/outreach/:jobId", (ctx) => {
    const companyId = pathUuid(ctx, "companyId")
    const jobId = pathUuid(ctx, "jobId")
    const record = db.outreachJobs.find(
      (j) => j.job.id === jobId && j.job.company_id === companyId
    )
    if (!record) throw fail.notFound("Outreach job not found")
    return json<OutreachJobOut>(record.job)
  }),
]
