/**
 * Alert rules ("auto signals"), notifications and the company watch (backend core/modules/alerts/router.py).
 * Everything is scoped to the signed-in user.
 */
import type {
  AlertRuleInExtra,
  AlertRuleOutExtra,
  NotificationRow,
  RulePreviewOutExtra,
  RuleScopeExtra,
} from "@/api/extra"
import type {
  AlertRuleUpdate,
  ReadAllOut,
  RuleTrigger,
  SignalVerdict,
  UnreadCountOut,
} from "@/api/generated/model"

import { nextId } from "../data/ids"
import { SIGNAL_CATEGORIES } from "../data/meta"
import { isoNow } from "../data/time"
import { db } from "../db"
import { previewRule, unwatchCompany, watchCompany } from "../engine/alerts"
import type { AlertRuleRecord, NotificationRecord } from "../types"
import { companyOrThrow } from "./accounts"
import {
  fail,
  json,
  noContent,
  pathUuid,
  queryBool,
  queryInt,
  readJson,
  route,
  validateBody,
  type ValidationItem,
} from "./http"

const TRIGGER_KINDS = ["signal", "tier", "jobs_threshold"] as const
const CHANNELS = ["inapp", "email"] as const
const FREQUENCIES = ["instant", "twice_daily", "daily"] as const
const STRENGTHS = ["weak", "moderate", "strong"]
const MAX_JOBS_WINDOW_H = 24 * 30

const ruleOut = ({
  org_id: _org,
  ...rule
}: AlertRuleRecord): AlertRuleOutExtra => rule

/** The user's current verdict on the notification's signal (`my_feedback` is read, never stored). */
function myVerdict(signalId: string, userId: string): SignalVerdict | null {
  const vote = db.feedback.find(
    (f) =>
      f.user_id === userId &&
      f.target_type === "signal" &&
      f.target_id === signalId
  )
  return (vote?.verdict as SignalVerdict | undefined) ?? null
}

const notificationOut = ({
  user_id: userId,
  ...row
}: NotificationRecord): NotificationRow => ({
  ...row,
  signal: row.signal
    ? { ...row.signal, my_feedback: myVerdict(row.signal.id, userId) }
    : (row.signal ?? null),
})

/** RuleTrigger's validator (alerts/schemas.py): fields that belong to other kinds are rejected. */
function checkTrigger(trigger: RuleTrigger, errors: ValidationItem[]) {
  const loc = ["body", "trigger"]
  const error = (msg: string) =>
    errors.push({ loc, msg: `Value error, ${msg}`, type: "value_error" })
  if (!TRIGGER_KINDS.includes(trigger.kind)) {
    errors.push({
      loc: [...loc, "kind"],
      msg: "Input should be 'signal', 'tier' or 'jobs_threshold'",
      type: "literal_error",
    })
    return
  }
  if (trigger.kind === "jobs_threshold") {
    if (trigger.jobs_min == null)
      error("jobs_min is required for a jobs_threshold trigger")
    else if (trigger.jobs_min < 1)
      errors.push({
        loc: [...loc, "jobs_min"],
        msg: "Input should be greater than or equal to 1",
        type: "greater_than_equal",
      })
    const window = trigger.jobs_window_h
    if (window != null && (window < 1 || window > MAX_JOBS_WINDOW_H))
      errors.push({
        loc: [...loc, "jobs_window_h"],
        msg: `Input should be less than or equal to ${MAX_JOBS_WINDOW_H}`,
        type: "less_than_equal",
      })
  } else if (trigger.jobs_min != null || trigger.jobs_window_h != null) {
    error("jobs_min and jobs_window_h apply to jobs_threshold triggers only")
  }
  if (trigger.kind !== "tier" && trigger.tier_to != null)
    error("tier_to applies to tier triggers only")
  if (
    trigger.kind !== "signal" &&
    (trigger.categories?.length ||
      trigger.polarity ||
      trigger.min_strength ||
      trigger.levels)
  )
    error(
      "categories, polarity, min_strength and levels apply to signal triggers only"
    )
  for (const [category, level] of Object.entries(trigger.levels ?? {})) {
    if (!SIGNAL_CATEGORIES.includes(category as never))
      errors.push({
        loc: [...loc, "levels", category, "[key]"],
        msg: "Input should be a known signal category",
        type: "literal_error",
      })
    if (!STRENGTHS.includes(level))
      errors.push({
        loc: [...loc, "levels", category],
        msg: "Input should be 'weak', 'moderate' or 'strong'",
        type: "literal_error",
      })
  }
}

const hasIcpFilter = (scope: RuleScopeExtra) =>
  Boolean(
    scope.countries?.length ||
    scope.industries?.length ||
    scope.employees_min != null ||
    scope.employees_max != null
  )

/** A rule that adds companies from the news listens to moderate or hotter signals only (ТЗ B5). */
const warmEnough = (trigger: RuleTrigger) =>
  trigger.kind === "signal" &&
  (trigger.levels && Object.keys(trigger.levels).length
    ? Object.values(trigger.levels).every((level) => level !== "weak")
    : trigger.min_strength === "moderate" || trigger.min_strength === "strong")

/**
 * RuleScope's validators: ISO-2 countries (upper-cased), at least ≤ at most, and a rule that adds new
 * companies from the news must narrow them down and skip weak signals, or it catches the whole world.
 */
function checkScope(
  scope: RuleScopeExtra | undefined,
  errors: ValidationItem[],
  trigger?: RuleTrigger
) {
  if (!scope) return
  if (scope.include_new_companies) {
    if (!hasIcpFilter(scope))
      errors.push({
        loc: ["body", "scope"],
        msg: "Value error, a rule that adds new companies needs a country, industry or size filter",
        type: "value_error",
      })
    if (trigger && !warmEnough(trigger))
      errors.push({
        loc: ["body", "trigger", "min_strength"],
        msg: "Value error, a rule that adds new companies needs signals of moderate strength or more",
        type: "value_error",
      })
  }
  for (const code of scope.countries ?? [])
    if (!/^[A-Za-z]{2}$/.test(code))
      errors.push({
        loc: ["body", "scope", "countries"],
        msg: `Value error, not an ISO-2 country code: ${code}`,
        type: "value_error",
      })
  if (
    scope.employees_min != null &&
    scope.employees_max != null &&
    scope.employees_min > scope.employees_max
  )
    errors.push({
      loc: ["body", "scope"],
      msg: "Value error, employees_min must not exceed employees_max",
      type: "value_error",
    })
}

function normalizeTrigger(trigger: RuleTrigger): RuleTrigger {
  const levels =
    trigger.levels && Object.keys(trigger.levels).length ? trigger.levels : null
  return trigger.kind === "jobs_threshold"
    ? { ...trigger, jobs_window_h: trigger.jobs_window_h ?? 24 }
    : { ...trigger, levels }
}

function parseRule(body: unknown): AlertRuleInExtra {
  const rule = validateBody<AlertRuleInExtra>(
    body,
    {
      name: { type: "string", min: 1, max: 255, required: true },
      is_active: { type: "bool" },
      channels: { type: "list", items: { enum: CHANNELS }, minItems: 1 },
      email_frequency: { type: "string", enum: FREQUENCIES },
      scope: { type: "object" },
      trigger: { type: "object", required: true },
    },
    { forbidExtra: true }
  )
  const errors: ValidationItem[] = []
  checkTrigger(rule.trigger, errors)
  checkScope(rule.scope, errors, rule.trigger)
  if (errors.length) throw fail.validation(errors)
  return {
    ...rule,
    channels: rule.channels ?? ["inapp"],
    email_frequency: rule.email_frequency ?? "instant",
    scope: rule.scope ?? {},
    trigger: normalizeTrigger(rule.trigger),
  }
}

function ownRule(ruleId: string, userId: string) {
  const rule = db.alertRules.find(
    (r) => r.id === ruleId && r.user_id === userId
  )
  if (!rule) throw fail.notFound("Alert rule not found")
  return rule
}

const scopeOf = (scope: RuleScopeExtra | undefined): RuleScopeExtra => ({
  company_ids: scope?.company_ids ?? null,
  service_ids: scope?.service_ids ?? null,
  countries: scope?.countries?.length
    ? [...new Set(scope.countries.map((code) => code.toUpperCase()))]
    : null,
  industries: scope?.industries?.length ? scope.industries : null,
  employees_min: scope?.employees_min ?? null,
  employees_max: scope?.employees_max ?? null,
  ...(scope?.include_new_companies ? { include_new_companies: true } : {}),
})

export const alertHandlers = [
  route("get", "/alerts/rules", ({ user }) =>
    json<AlertRuleOutExtra[]>(
      db.alertRules
        .filter((r) => r.user_id === user.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(ruleOut)
    )
  ),

  route("post", "/alerts/rules", async ({ request, user }) => {
    const body = parseRule(await readJson(request))
    const now = isoNow()
    const rule: AlertRuleRecord = {
      id: nextId(db),
      org_id: db.org.id,
      user_id: user.id,
      name: body.name,
      is_active: body.is_active ?? true,
      channels: body.channels ?? ["inapp"],
      email_frequency: body.email_frequency ?? "instant",
      scope: scopeOf(body.scope),
      trigger: body.trigger,
      created_at: now,
      updated_at: now,
    }
    db.alertRules.push(rule)
    return json<AlertRuleOutExtra>(ruleOut(rule), 201)
  }),

  route("post", "/alerts/rules/preview", async ({ request, user }) => {
    const body = parseRule(await readJson(request))
    return json<RulePreviewOutExtra>(previewRule(db, body, user.id))
  }),

  route("patch", "/alerts/rules/:ruleId", async (ctx) => {
    const rule = ownRule(pathUuid(ctx, "ruleId"), ctx.user.id)
    const body = validateBody<AlertRuleUpdate>(
      await readJson(ctx.request),
      {
        name: { type: "string", min: 1, max: 255, nullable: true },
        is_active: { type: "bool", nullable: true },
        channels: {
          type: "list",
          items: { enum: CHANNELS },
          minItems: 1,
          nullable: true,
        },
        email_frequency: { type: "string", enum: FREQUENCIES, nullable: true },
        scope: { type: "object", nullable: true },
        trigger: { type: "object", nullable: true },
      },
      { forbidExtra: true }
    )
    const errors: ValidationItem[] = []
    if (body.trigger) checkTrigger(body.trigger, errors)
    if (body.scope) checkScope(body.scope, errors, body.trigger ?? rule.trigger)
    if (errors.length) throw fail.validation(errors)
    if (body.name != null) rule.name = body.name
    if (body.is_active != null) rule.is_active = body.is_active
    if (body.channels != null) rule.channels = body.channels
    if (body.email_frequency != null)
      rule.email_frequency = body.email_frequency
    if (body.scope != null) rule.scope = scopeOf(body.scope)
    if (body.trigger != null) rule.trigger = normalizeTrigger(body.trigger)
    rule.updated_at = isoNow()
    return json<AlertRuleOutExtra>(ruleOut(rule))
  }),

  route("delete", "/alerts/rules/:ruleId", (ctx) => {
    const rule = ownRule(pathUuid(ctx, "ruleId"), ctx.user.id)
    db.alertRules = db.alertRules.filter((r) => r.id !== rule.id)
    return noContent()
  }),

  route("get", "/notifications", ({ url, user }) => {
    const unreadOnly = queryBool(url, "unread_only") ?? false
    const limit = queryInt(url, "limit", 50, { ge: 1, le: 200 })
    const rows = db.notifications
      .filter((n) => n.user_id === user.id && (!unreadOnly || !n.read_at))
      .sort(
        (a, b) =>
          b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id)
      )
      .slice(0, limit)
    return json<NotificationRow[]>(rows.map(notificationOut))
  }),

  route("get", "/notifications/unread-count", ({ user }) =>
    json<UnreadCountOut>({
      count: db.notifications.filter((n) => n.user_id === user.id && !n.read_at)
        .length,
    })
  ),

  route("post", "/notifications/read-all", ({ user }) => {
    const now = isoNow()
    let updated = 0
    for (const n of db.notifications) {
      if (n.user_id !== user.id || n.read_at) continue
      n.read_at = now
      updated += 1
    }
    return json<ReadAllOut>({ updated })
  }),

  route("post", "/notifications/:notificationId/read", (ctx) => {
    const id = pathUuid(ctx, "notificationId")
    const row = db.notifications.find(
      (n) => n.id === id && n.user_id === ctx.user.id
    )
    if (!row) throw fail.notFound("Notification not found")
    row.read_at ??= isoNow()
    return json<NotificationRow>(notificationOut(row))
  }),

  route("post", "/companies/:id/watch", (ctx) => {
    const company = companyOrThrow(pathUuid(ctx))
    return json<AlertRuleOutExtra>(
      ruleOut(watchCompany(db, ctx.user.id, company))
    )
  }),

  route("delete", "/companies/:id/watch", (ctx) => {
    const company = companyOrThrow(pathUuid(ctx))
    unwatchCompany(db, ctx.user.id, company.id)
    return noContent()
  }),
]
