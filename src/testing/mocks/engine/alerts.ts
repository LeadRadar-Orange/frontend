/**
 * Alert rules ("auto signals") and notifications (backend core/modules/alerts/service.py): matching outbox
 * events against the users' rules, rendering the notification, the 30-day preview, the job-postings
 * threshold and the one-click company watch.
 */
import type {
  AlertRuleInExtra,
  NotificationSignal,
  NotificationTierChange,
  RulePreviewOutExtra,
} from "@/api/extra"
import type {
  CompanyOut,
  DomainEventOut,
  LeadTierChangedEvent,
  NotificationPreview,
  SignalDetectedEvent,
} from "@/api/generated/model"

import { nextId } from "../data/ids"
import { iso } from "../data/time"
import type {
  AlertRuleRecord,
  DbState,
  DiscoveryCandidate,
  NotificationRecord,
} from "../types"
import { hookFor } from "./hook"
import { strengthRank, trendKind } from "./trends"

const DAY_MS = 86_400_000
const PREVIEW_WINDOW_MS = 30 * DAY_MS
const PREVIEW_SAMPLE = 10
const DEFAULT_JOBS_WINDOW_H = 24

const TREND_LABELS: Record<string, string> = {
  hiring: "Hiring",
  layoffs: "Layoffs",
  cost_cutting: "Cost cutting",
  cyber_incident: "Cyber incident",
  leadership_change: "Leadership change",
  growth: "Growth",
  ai_automation: "AI & automation",
  compliance: "Compliance",
  distress: "Financial distress",
}

const WHY_IT_MATTERS: Record<string, string> = {
  hiring:
    "hiring for these roles usually means budget for tooling and a team that needs to deliver.",
  layoffs:
    "job cuts come with pressure to keep output up with fewer people — automation budgets open.",
  cost_cutting:
    "a cost programme needs quick, measurable savings; efficiency projects get funded.",
  cyber_incident:
    "after an incident, security spend is approved fast and the board asks for a plan.",
  leadership_change:
    "a new leader reviews vendors and starts initiatives in the first 100 days.",
  growth:
    "expansion and fresh capital mean new processes to build and money to spend on them.",
  ai_automation:
    "an active AI or automation agenda is the best sign of an open door for this service.",
  compliance:
    "a regulatory deadline creates a budget and a date the buyer cannot move.",
  distress: "spending blockers: worth knowing before investing sales time.",
}

/** The rendered notification before it is stored (`Draft`), with the snapshot the inbox opens (ТЗ B2). */
export interface Draft {
  company_id: string
  service_id: string | null
  kind: NotificationRecord["kind"]
  trend_kind: NotificationRecord["trend_kind"]
  category: NotificationRecord["category"]
  strength: NotificationRecord["strength"]
  title: string
  body: string
  url: string
  event_id: string | null
  occurred_at: string
  signal: NotificationSignal | null
  tier_change: NotificationTierChange | null
  new_company: boolean
}

type RuleLike = Pick<
  AlertRuleRecord,
  | "org_id"
  | "user_id"
  | "is_active"
  | "channels"
  | "scope"
  | "trigger"
  | "email_frequency"
> & { id?: string }

type Firmographics = Pick<
  CompanyOut,
  "country_code" | "industry_ids" | "employees"
>

function origin() {
  return typeof window !== "undefined" && window.location?.origin
    ? window.location.origin
    : "http://localhost"
}

/** The lead page in the SPA (`lead_link`). */
export function leadUrl(companyId: string, serviceId: string | null) {
  const url = `${origin()}/companies/${companyId}`
  return serviceId ? `${url}?service=${serviceId}` : url
}

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const label = (kind: string) =>
  TREND_LABELS[kind] ??
  kind.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())

/** First sentence of the summary, shortened for a title. */
function gist(text: string, limit = 90) {
  const clean = text.split(/\s+/).join(" ").trim()
  if (!clean) return ""
  const first = clean.split(/(?<=[.!?])\s/, 1)[0]
  return first.length <= limit
    ? first
    : `${first.slice(0, limit - 1).trimEnd()}…`
}

function renderSignal(event: SignalDetectedEvent): Draft {
  const p = event.payload
  const kind = trendKind(p.category, p.summary, p.quote)
  const company = p.company_name || p.domain || "a company"
  const heading = kind ? label(kind) : label(p.category || "new")
  const short = gist(p.summary)
  const lines = [p.summary]
  if (p.quote)
    lines.push(`"${p.quote}"${p.source_name ? ` — ${p.source_name}` : ""}`)
  if (kind && WHY_IT_MATTERS[kind])
    lines.push(`Why it matters: ${WHY_IT_MATTERS[kind]}`)
  return {
    company_id: p.company_id,
    service_id: p.service_id,
    kind: "signal",
    trend_kind: kind,
    category: p.category,
    strength: p.strength,
    title: short
      ? `${heading} at ${company}: ${short}`
      : `${heading} signal at ${company}`,
    body: lines.filter(Boolean).join("\n"),
    url: leadUrl(p.company_id, p.service_id),
    event_id: event.id,
    occurred_at: event.created_at,
    signal: {
      id: p.signal_id,
      summary: p.summary,
      quote: p.quote,
      source_name: p.source_name,
      source_url: p.url,
      event_date: null,
      polarity: p.polarity,
      why_it_matters:
        kind && WHY_IT_MATTERS[kind] ? sentence(WHY_IT_MATTERS[kind]) : null,
      my_feedback: null,
    },
    tier_change: null,
    new_company: false,
  }
}

function renderTier(event: LeadTierChangedEvent): Draft {
  const p = event.payload
  const company = p.company_name || p.domain || "a company"
  const lines = [
    `Tier ${p.tier_before ?? "new"} → ${p.tier_after}; priority ${p.priority} (fit ${p.fit}, intent ${p.intent}, risk ${p.risk}).`,
  ]
  const why = p.why_now.map((r) => r.text).filter(Boolean)
  if (why.length) lines.push(`Why now: ${why.join(" ")}`)
  return {
    company_id: p.company_id,
    service_id: p.service_id,
    kind: "tier",
    trend_kind: null,
    category: null,
    strength: null,
    title: `${company} is now ${p.tier_after.toUpperCase()} for ${p.service_name || "the service"}`,
    body: lines.join("\n"),
    url: leadUrl(p.company_id, p.service_id),
    event_id: event.id,
    occurred_at: event.created_at,
    signal: null,
    tier_change: {
      tier_before: p.tier_before,
      tier_after: p.tier_after,
      priority: p.priority,
      why_now: p.why_now,
      hook: hookFor({
        companyName: company,
        priority: p.priority,
        disqualified: p.disqualified,
        why_now: p.why_now,
      }).hook,
    },
    new_company: false,
  }
}

/** Company, service and firmographic scope (`in_scope`); unknown size or country never matches a limit. */
export function inScope(
  rule: Pick<RuleLike, "scope">,
  companyId: string,
  serviceId: string | null,
  company?: Firmographics | null
) {
  const scope = rule.scope
  if (scope.company_ids != null && !scope.company_ids.includes(companyId))
    return false
  if (
    scope.service_ids != null &&
    (!serviceId || !scope.service_ids.includes(serviceId))
  )
    return false
  if (scope.countries?.length) {
    if (
      !company?.country_code ||
      !scope.countries.includes(company.country_code)
    )
      return false
  }
  if (scope.industries?.length) {
    if (!company?.industry_ids.some((id) => scope.industries?.includes(id)))
      return false
  }
  if (scope.employees_min != null || scope.employees_max != null) {
    const employees = company?.employees
    if (employees == null) return false
    if (scope.employees_min != null && employees < scope.employees_min)
      return false
    if (scope.employees_max != null && employees > scope.employees_max)
      return false
  }
  return true
}

function matchesTrigger(rule: RuleLike, event: DomainEventOut) {
  const trigger = rule.trigger
  if (trigger.kind === "signal" && event.type === "signal.detected") {
    const p = event.payload
    if (trigger.levels) {
      const level = trigger.levels[p.category]
      if (!level || strengthRank(p.strength) < strengthRank(level)) return false
    }
    if (trigger.categories != null) {
      const kind = trendKind(p.category, p.summary, p.quote)
      if (!kind || !trigger.categories.includes(kind)) return false
    }
    if (trigger.polarity && p.polarity !== trigger.polarity) return false
    if (
      trigger.min_strength &&
      strengthRank(p.strength) < strengthRank(trigger.min_strength)
    )
      return false
    return true
  }
  if (trigger.kind === "tier" && event.type === "lead.tier_changed") {
    return (
      trigger.tier_to == null ||
      trigger.tier_to.includes(event.payload.tier_after)
    )
  }
  return false
}

/** The rendered notification when the rule fires for the event, else null. */
export function matchEvent(
  rule: RuleLike,
  event: DomainEventOut,
  company?: Firmographics | null
): Draft | null {
  if (!rule.is_active) return null
  if (event.type !== "signal.detected" && event.type !== "lead.tier_changed")
    return null
  const { company_id: companyId, service_id: serviceId } = event.payload
  if (!inScope(rule, companyId, serviceId, company)) return null
  if (!matchesTrigger(rule, event)) return null
  return event.type === "signal.detected"
    ? renderSignal(event)
    : renderTier(event)
}

function store(
  state: DbState,
  rule: AlertRuleRecord,
  draft: Draft,
  createdAt: string
): NotificationRecord | null {
  if (
    draft.event_id &&
    state.notifications.some(
      (n) => n.rule_id === rule.id && n.event_id === draft.event_id
    )
  )
    return null
  const row: NotificationRecord = {
    id: nextId(state),
    user_id: rule.user_id,
    rule_id: rule.id,
    event_id: draft.event_id,
    company_id: draft.company_id,
    service_id: draft.service_id,
    kind: draft.kind,
    trend_kind: draft.trend_kind,
    category: draft.category,
    strength: draft.strength,
    title: draft.title,
    body: draft.body,
    url: draft.url,
    signal: draft.signal,
    tier_change: draft.tier_change,
    new_company: draft.new_company,
    created_at: createdAt,
    read_at: null,
    // No SMTP in the mock: instant e-mails count as sent, digests wait for the next digest run.
    delivered: rule.channels.includes("email")
      ? { email: rule.email_frequency === "instant" ? "sent" : "queued" }
      : {},
  }
  state.notifications.push(row)
  return row
}

/** Every active rule of the org that matches the event gets one notification (`deliver_event`). */
export function deliverEvent(
  state: DbState,
  event: DomainEventOut,
  createdAt = event.created_at
) {
  const created: NotificationRecord[] = []
  const payload = event.payload
  const company =
    "company_id" in payload
      ? state.companies.find((c) => c.id === payload.company_id)
      : undefined
  for (const rule of state.alertRules) {
    if (rule.trigger.kind === "jobs_threshold") continue
    const draft = matchEvent(rule, event, company)
    if (!draft) continue
    // A company the news brought in: its first notification from a rule that adds new companies (ТЗ B5).
    draft.new_company =
      !!rule.scope.include_new_companies &&
      (company?.origin as string | undefined) === "news" &&
      !state.notifications.some(
        (n) => n.rule_id === rule.id && n.company_id === draft.company_id
      )
    const row = store(state, rule, draft, createdAt)
    if (row) created.push(row)
  }
  return created
}

/** Appends an outbox event to the activity feed and delivers it to the alert rules. */
export function emitEvent(state: DbState, event: DomainEventOut) {
  state.events.push(event)
  deliverEvent(state, event)
}

/** Companies in scope whose job postings in the window reach the threshold (`jobs_threshold_drafts`). */
export function jobsThresholdDrafts(
  state: DbState,
  rule: RuleLike,
  now = new Date()
): Draft[] {
  const jobsMin = rule.trigger.jobs_min ?? 1
  const windowH = rule.trigger.jobs_window_h ?? DEFAULT_JOBS_WINDOW_H
  const since = now.getTime() - windowH * 3_600_000
  const serviceId = rule.scope.service_ids?.[0] ?? null
  const counts = new Map<string, number>()
  for (const d of state.documents) {
    if (d.source_type !== "jobs" || !d.published_at) continue
    if (Date.parse(d.published_at) < since) continue
    counts.set(d.company_id, (counts.get(d.company_id) ?? 0) + 1)
  }
  return state.companies
    .filter((c) => (counts.get(c.id) ?? 0) >= jobsMin)
    .filter((c) => inScope(rule, c.id, serviceId, c))
    .sort(
      (a, b) =>
        (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) ||
        a.name.localeCompare(b.name)
    )
    .map((c) => {
      const count = counts.get(c.id) ?? 0
      return {
        company_id: c.id,
        service_id: serviceId,
        kind: "jobs_threshold" as const,
        trend_kind: "hiring" as const,
        category: null,
        strength: null,
        title: `Hiring spike at ${c.name}: ${count} job postings`,
        body: `${count} job postings appeared in the last ${windowH} h (your threshold: ${jobsMin}).\nWhy it matters: ${WHY_IT_MATTERS.hiring}`,
        url: leadUrl(c.id, serviceId),
        event_id: null,
        occurred_at: iso(now),
        signal: null,
        tier_change: null,
        new_company: false,
      }
    })
}

/** One pass over the jobs_threshold rules; a (rule, company) is notified once per window. */
export function evaluateJobsThresholds(state: DbState, now = new Date()) {
  const created: NotificationRecord[] = []
  for (const rule of state.alertRules) {
    if (!rule.is_active || rule.trigger.kind !== "jobs_threshold") continue
    const windowH = rule.trigger.jobs_window_h ?? DEFAULT_JOBS_WINDOW_H
    const since = now.getTime() - windowH * 3_600_000
    for (const draft of jobsThresholdDrafts(state, rule, now)) {
      const already = state.notifications.some(
        (n) =>
          n.rule_id === rule.id &&
          n.company_id === draft.company_id &&
          Date.parse(n.created_at) >= since
      )
      if (already) continue
      const row = store(state, rule, draft, iso(now))
      if (row) created.push(row)
    }
  }
  return created
}

const preview = (draft: Draft): NotificationPreview => ({
  company_id: draft.company_id,
  service_id: draft.service_id,
  kind: draft.kind,
  trend_kind: draft.trend_kind,
  category: draft.category,
  strength: draft.strength,
  title: draft.title,
  body: draft.body,
  url: draft.url,
  occurred_at: draft.occurred_at,
  signal: draft.signal,
  tier_change: draft.tier_change,
  new_company: draft.new_company,
})

/**
 * Companies outside the list the rule would have added (ТЗ B5 stage 2): the mock has no news archive,
 * so the discovery candidates that fit the rule's filters stand in for the companies the news named.
 */
export function newCompanyCandidates(
  state: DbState,
  rule: Pick<RuleLike, "scope" | "trigger">
): DiscoveryCandidate[] {
  const scope = rule.scope
  if (!scope.include_new_companies || rule.trigger.kind !== "signal") return []
  const known = new Set(state.companies.map((c) => c.domain))
  const filters = { scope: { ...scope, company_ids: null, service_ids: null } }
  return state.candidates.filter(
    (c) => !known.has(c.domain) && inScope(filters, c.domain, null, c)
  )
}

/** What the rule would have produced over the last 30 days (`preview_rule`). */
export function previewRule(
  state: DbState,
  body: AlertRuleInExtra,
  userId: string,
  now = new Date()
): RulePreviewOutExtra {
  const rule: RuleLike = {
    org_id: state.org.id,
    user_id: userId,
    is_active: true,
    channels: body.channels ?? ["inapp"],
    scope: body.scope ?? {},
    trigger: body.trigger,
    email_frequency: body.email_frequency ?? "instant",
  }
  if (body.trigger.kind === "jobs_threshold") {
    const drafts = jobsThresholdDrafts(state, rule, now)
    return {
      count: drafts.length,
      notifications: drafts.slice(0, PREVIEW_SAMPLE).map(preview),
      new_companies: null,
    }
  }
  const type =
    body.trigger.kind === "signal" ? "signal.detected" : "lead.tier_changed"
  const since = now.getTime() - PREVIEW_WINDOW_MS
  const events = state.events
    .filter((e) => e.type === type && Date.parse(e.created_at) >= since)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
  let count = 0
  const sample: RulePreviewOutExtra["notifications"] = []
  const companies = new Map(state.companies.map((c) => [c.id, c]))
  for (const event of events) {
    const payload = event.payload
    const company =
      "company_id" in payload ? companies.get(payload.company_id) : undefined
    const draft = matchEvent(rule, event, company)
    if (!draft) continue
    count += 1
    if (sample.length < PREVIEW_SAMPLE) sample.push(preview(draft))
  }
  const fresh = newCompanyCandidates(state, rule)
  return {
    count,
    notifications: sample,
    new_companies: rule.scope.include_new_companies ? fresh.length : null,
  }
}

// --- watch (one-click rule per company) ----------------------------------------------------------------

const watchesOnly = (rule: AlertRuleRecord, companyId: string) =>
  rule.scope.company_ids?.length === 1 &&
  rule.scope.company_ids[0] === companyId

/**
 * Creates or re-activates the user's "<company> — any signal" rule (`watch_company`) and switches the
 * company's re-checks on: a watched company that is never re-checked would never produce a signal (ТЗ B1).
 */
export function watchCompany(
  state: DbState,
  userId: string,
  company: { id: string; name: string },
  now = new Date()
): AlertRuleRecord {
  const record = state.companies.find((c) => c.id === company.id)
  if (record && !record.is_tracked) {
    record.is_tracked = true
    record.updated_at = iso(now)
  }
  const existing = state.alertRules
    .filter(
      (r) =>
        r.user_id === userId &&
        r.trigger.kind === "signal" &&
        watchesOnly(r, company.id)
    )
    .sort(
      (a, b) =>
        Number(b.is_active) - Number(a.is_active) ||
        a.created_at.localeCompare(b.created_at)
    )[0]
  if (existing) {
    existing.is_active = true
    existing.updated_at = iso(now)
    return existing
  }
  const rule: AlertRuleRecord = {
    id: nextId(state),
    org_id: state.org.id,
    user_id: userId,
    name: `${company.name} — any signal`,
    is_active: true,
    channels: ["inapp", "email"],
    email_frequency: "instant",
    scope: { company_ids: [company.id], service_ids: null },
    trigger: { kind: "signal" },
    created_at: iso(now),
    updated_at: iso(now),
  }
  state.alertRules.push(rule)
  return rule
}

/**
 * Starts watching a company the user just worked on (pushed to HubSpot, drafted outreach), unless the
 * user has a watch on it already or switched one off (ТЗ B4). True when a watch was started now.
 */
export function autoWatch(
  state: DbState,
  userId: string,
  company: { id: string; name: string },
  now = new Date()
): boolean {
  const known = state.alertRules.some(
    (r) =>
      r.user_id === userId &&
      r.trigger.kind === "signal" &&
      watchesOnly(r, company.id)
  )
  if (known) return false
  watchCompany(state, userId, company, now)
  return true
}

/** Deactivates the user's rules scoped to exactly this company (`unwatch_company`). */
export function unwatchCompany(
  state: DbState,
  userId: string,
  companyId: string,
  now = new Date()
) {
  let count = 0
  for (const rule of state.alertRules) {
    if (rule.user_id !== userId || !rule.is_active) continue
    if (!watchesOnly(rule, companyId)) continue
    rule.is_active = false
    rule.updated_at = iso(now)
    count += 1
  }
  return count
}

/** Every company named in the user's active rules (`watched_company_ids`). */
export function watchedCompanyIds(state: DbState, userId: string) {
  const ids = new Set<string>()
  for (const rule of state.alertRules) {
    if (rule.user_id !== userId || !rule.is_active) continue
    for (const id of rule.scope.company_ids ?? []) ids.add(id)
  }
  return ids
}
