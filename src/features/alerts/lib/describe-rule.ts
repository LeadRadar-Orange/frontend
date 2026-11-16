import type { AlertRuleOutExtra } from "@/api/extra"
import type { Strength, TrendKind } from "@/api/generated/model"
import { formatNumber } from "@/lib/format"
import { temperatureLabels, tierLabels } from "@/lib/labels"

import { TOPIC_CARDS } from "./rule-form"

type Names = {
  category: (category: string) => string
  company: (id: string) => string
  service: (id: string) => string
}

export const frequencyLabels = {
  instant: "as soon as found",
  twice_daily: "in a digest twice a day",
  daily: "in a daily digest",
} as const

function list(items: string[], joiner = "or") {
  if (items.length <= 1) return items.join("")
  return `${items.slice(0, -1).join(", ")} ${joiner} ${items.at(-1)}`
}

/** "Medium or hotter" for a minimum temperature. */
export function atLeast(strength: Strength | null | undefined) {
  if (!strength || strength === "weak") return "any strength"
  return strength === "strong"
    ? `${temperatureLabels.strong} only`
    : `${temperatureLabels.moderate} or hotter`
}

/** The topic cards' words for the trend kinds a rule listens to: "they start hiring or get hit by a cyber attack". */
function topicPhrases(kinds: TrendKind[]) {
  const phrases: string[] = []
  for (const card of TOPIC_CARDS) {
    if (card.trends.some((kind) => kinds.includes(kind)))
      phrases.push(card.title.replace(/^They /, ""))
  }
  return phrases
}

/** What fires the rule, as the second half of "Tell me when…". */
export function describeTrigger(rule: AlertRuleOutExtra, names: Names) {
  const { trigger } = rule
  if (trigger.kind === "tier")
    return `a lead becomes ${list((trigger.tier_to ?? ["hot"]).map((tier) => tierLabels[tier]))}`
  if (trigger.kind === "jobs_threshold")
    return `they post ${formatNumber(trigger.jobs_min ?? 1)}+ jobs in ${
      trigger.jobs_window_h && trigger.jobs_window_h !== 24
        ? `${trigger.jobs_window_h} hours`
        : "a day"
    }`
  const strong =
    trigger.min_strength === "strong" ? " (strong signals only)" : ""
  if (trigger.categories?.length)
    return `they ${list(topicPhrases(trigger.categories))}${strong}`
  if (trigger.levels && Object.keys(trigger.levels).length)
    return `there is news about ${list(Object.keys(trigger.levels).map(names.category))}`
  return `anything new happens${strong}`
}

/** Which companies and service: "all companies", "DHL Group and 2 more", "companies you watch". */
export function describeScope(
  rule: AlertRuleOutExtra,
  names: Names,
  watchedIds: string[] = []
) {
  const { scope } = rule
  const ids = scope.company_ids ?? []
  let where = "all companies"
  if (ids.length) {
    const watched =
      watchedIds.length === ids.length &&
      watchedIds.every((id) => ids.includes(id))
    where = watched
      ? "companies you watch"
      : ids.length > 2
        ? `${names.company(ids[0])} and ${ids.length - 1} more`
        : list(ids.map(names.company), "and")
  } else if (
    scope.countries?.length ||
    scope.industries?.length ||
    scope.employees_min != null ||
    scope.employees_max != null
  ) {
    where = "companies like your ideal customer"
  }
  if (scope.include_new_companies)
    where = `${where}, new ones from the news too`
  const service = scope.service_ids?.length
    ? scope.service_ids.map(names.service).join(", ")
    : "all services"
  return `${where} · ${service}`
}

/** "in the app and by e-mail". */
export function describeDelivery(rule: AlertRuleOutExtra) {
  const mail = rule.channels.includes("email")
  return mail ? "in the app and by e-mail" : "in the app"
}

/** The whole rule as one sentence: "Tell me when they start hiring · all companies · in the app and by e-mail". */
export function describeRule(
  rule: AlertRuleOutExtra,
  names: Names,
  watchedIds: string[] = []
) {
  return `Tell me when ${describeTrigger(rule, names)} · ${describeScope(rule, names, watchedIds)} · ${describeDelivery(rule)}`
}
