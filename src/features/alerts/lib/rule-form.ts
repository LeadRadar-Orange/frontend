/**
 * The auto signal editor is three plain questions (which companies, tell me when, how to notify) on a
 * flat form. The API stores a rule as scope + trigger + delivery (backend core/modules/alerts/schemas.py)
 * with ONE trigger kind, so a form that ticks topic cards and "a lead becomes Hot" and "a hiring spike"
 * saves as up to three rules; the list shows each one as a sentence.
 *
 * "Companies like my ideal customer" narrows by market, industry and size instead of a list, and can also
 * bring in companies that are not in the list yet, found in the news (backend ТЗ B5).
 */
import type {
  AlertRuleInExtra,
  AlertRuleOutExtra,
  RuleScopeExtra,
} from "@/api/extra"
import type { AlertRuleOut, Tier, TrendKind } from "@/api/generated/model"
import type { LeadSearch } from "@/lib/lead-search"

export type TopicId =
  | "hiring"
  | "cuts"
  | "cyber"
  | "boss"
  | "growth"
  | "compliance"
  | "distress"
  | "ai"

export type TopicCard = {
  id: TopicId
  title: string
  body: string
  /** The trend kinds the card listens to (trigger.categories). */
  trends: TrendKind[]
}

export const TOPIC_CARDS: TopicCard[] = [
  {
    id: "hiring",
    title: "They start hiring",
    body: "New job postings for roles your service supports.",
    trends: ["hiring"],
  },
  {
    id: "cuts",
    title: "They cut jobs or costs",
    body: "Layoffs or a savings programme: they need to do more with less.",
    trends: ["layoffs", "cost_cutting"],
  },
  {
    id: "cyber",
    title: "They get hit by a cyber attack",
    body: "A breach or incident: security budgets open fast.",
    trends: ["cyber_incident"],
  },
  {
    id: "boss",
    title: "New boss arrives",
    body: "A new CEO, CIO or department head reviews vendors.",
    trends: ["leadership_change"],
  },
  {
    id: "growth",
    title: "They grow or invest",
    body: "Expansion, funding or a new site: new processes to build.",
    trends: ["growth"],
  },
  {
    id: "compliance",
    title: "They face a compliance deadline",
    body: "A regulation with a date they cannot move.",
    trends: ["compliance"],
  },
  {
    id: "distress",
    title: "They are in financial trouble",
    body: "Money is tight: good to know before you invest sales time.",
    trends: ["distress"],
  },
  {
    id: "ai",
    title: "AI & automation projects",
    body: "They talk about automating or using AI: an open door.",
    trends: ["ai_automation"],
  },
]

export const JOBS_WINDOW_H = 24
export const DEFAULT_JOBS_MIN = 10

export type CompanyMode = "all" | "watched" | "specific" | "like"

export type RuleForm = {
  name: string
  isActive: boolean
  companyMode: CompanyMode
  companyIds: string[]
  topics: TopicId[]
  becomesHot: boolean
  hiringSpike: boolean
  jobsMin: number
  /** "Only strong signals": min_strength=strong on the topic rule. */
  strongOnly: boolean
  /** "Companies like my ideal customer": ISO-2 countries, industry ids and a size range. */
  countries: string[]
  industries: string[]
  employeesMin: number | null
  employeesMax: number | null
  /** Also companies not in the list yet, from the news (topic rules only). */
  newCompanies: boolean
  email: boolean
  /** The selected service; null only for rules that were saved for every service. */
  serviceId: string | null
}

export function emptyForm(serviceId: string | null): RuleForm {
  return {
    name: "",
    isActive: true,
    companyMode: "all",
    companyIds: [],
    topics: [],
    becomesHot: false,
    hiringSpike: false,
    jobsMin: DEFAULT_JOBS_MIN,
    strongOnly: false,
    countries: [],
    industries: [],
    employeesMin: null,
    employeesMax: null,
    newCompanies: false,
    email: true,
    serviceId,
  }
}

/** A market, an industry or a size: what "companies like my ideal customer" needs at least one of. */
export function hasIcpFilter(form: RuleForm) {
  return Boolean(
    form.countries.length ||
    form.industries.length ||
    form.employeesMin != null ||
    form.employeesMax != null
  )
}

const scopeHasIcp = (scope: RuleScopeExtra) =>
  Boolean(
    scope.countries?.length ||
    scope.industries?.length ||
    scope.employees_min != null ||
    scope.employees_max != null
  )

/** The topic cards whose trends cover the given kinds (a rule saved with `categories`). */
export function topicsForTrends(kinds: TrendKind[]): TopicId[] {
  return TOPIC_CARDS.filter((card) =>
    card.trends.some((kind) => kinds.includes(kind))
  ).map((card) => card.id)
}

/**
 * A rule of the API as an editable form. `watchedIds` tells a rule scoped to exactly the watched
 * companies from one scoped to a hand-picked list.
 */
export function formFromRule(
  rule: AlertRuleOutExtra,
  watchedIds: string[] = []
): RuleForm {
  const { scope, trigger } = rule
  const form = emptyForm(scope.service_ids?.[0] ?? null)
  form.name = rule.name
  form.isActive = rule.is_active
  form.email = rule.channels.includes("email")
  const ids = scope.company_ids ?? []
  if (ids.length) {
    const watched =
      watchedIds.length === ids.length &&
      watchedIds.every((id) => ids.includes(id))
    form.companyMode = watched ? "watched" : "specific"
    form.companyIds = ids
  } else if (scopeHasIcp(scope) || scope.include_new_companies) {
    form.companyMode = "like"
    form.countries = scope.countries ?? []
    form.industries = scope.industries ?? []
    form.employeesMin = scope.employees_min ?? null
    form.employeesMax = scope.employees_max ?? null
    form.newCompanies = !!scope.include_new_companies
  }
  if (trigger.kind === "tier") {
    form.becomesHot = true
  } else if (trigger.kind === "jobs_threshold") {
    form.hiringSpike = true
    form.jobsMin = trigger.jobs_min ?? DEFAULT_JOBS_MIN
  } else {
    const kinds = trigger.categories?.length
      ? trigger.categories
      : trigger.levels
        ? categoriesToTrends(Object.keys(trigger.levels))
        : []
    form.topics = kinds.length
      ? topicsForTrends(kinds)
      : TOPIC_CARDS.map((card) => card.id)
    form.strongOnly = trigger.min_strength === "strong"
  }
  return form
}

/** Signal categories behind each trend kind (backend leads/trends.py CATEGORY_TO_KIND, reversed). */
const CATEGORY_TRENDS: Record<string, TrendKind> = {
  hiring: "hiring",
  distress: "distress",
  cost_efficiency: "cost_cutting",
  incident: "cyber_incident",
  leadership_change: "leadership_change",
  expansion: "growth",
  investment: "growth",
  ai_automation: "ai_automation",
  digital_transformation: "ai_automation",
  compliance: "compliance",
}

function categoriesToTrends(categories: string[]): TrendKind[] {
  return [
    ...new Set(
      categories.flatMap((category) =>
        CATEGORY_TRENDS[category] ? [CATEGORY_TRENDS[category]] : []
      )
    ),
  ]
}

/** "Get auto signals for this search" (Leads): the search's topics as cards, Hot as the tier card. */
export function formFromSearch(
  search: LeadSearch,
  serviceId: string | null
): RuleForm {
  const form = emptyForm(search.serviceId ?? serviceId)
  if (search.trends.length) form.topics = topicsForTrends(search.trends)
  if (search.tier === "hot" && !search.trends.length) form.becomesHot = true
  if (search.temperature === "strong") form.strongOnly = true
  if (search.watched) form.companyMode = "watched"
  else if (search.countries.length || search.industries.length) {
    form.companyMode = "like"
    form.countries = search.countries
    form.industries = search.industries
  }
  return form
}

/** What is wrong with the form, as one sentence per problem (empty when it can be saved). */
export function formProblems(form: RuleForm): string[] {
  const problems: string[] = []
  if (!form.name.trim()) problems.push("Give the auto signal a name.")
  if (!form.topics.length && !form.becomesHot && !form.hiringSpike)
    problems.push("Pick at least one thing to tell you about.")
  if (form.hiringSpike && !(form.jobsMin >= 1))
    problems.push("The number of job postings must be 1 or more.")
  if (form.companyMode === "specific" && !form.companyIds.length)
    problems.push("Pick at least one company, or choose all companies.")
  if (form.companyMode === "like") {
    if (!hasIcpFilter(form))
      problems.push(
        "Pick a market, an industry or a company size for companies like your ideal customer."
      )
    if (
      form.employeesMin != null &&
      form.employeesMax != null &&
      form.employeesMin > form.employeesMax
    )
      problems.push("The smallest company size must not exceed the largest.")
    if (form.newCompanies && !form.topics.length)
      problems.push(
        "New companies come from news about the topics in step 2: tick at least one."
      )
  }
  return problems
}

const TIER_HOT: Tier[] = ["hot"]

/**
 * The request bodies of POST /alerts/rules: one rule per trigger kind the form asks for. `watchedIds`
 * is the list behind "Only companies I watch".
 */
export function ruleBodies(
  form: RuleForm,
  watchedIds: string[] = []
): AlertRuleInExtra[] {
  const companyIds =
    form.companyMode === "specific"
      ? form.companyIds
      : form.companyMode === "watched"
        ? watchedIds
        : null
  const like = form.companyMode === "like"
  const base: Omit<AlertRuleInExtra, "trigger" | "name"> = {
    is_active: form.isActive,
    channels: form.email ? ["inapp", "email"] : ["inapp"],
    email_frequency: "twice_daily",
    scope: {
      company_ids: companyIds?.length ? companyIds : null,
      service_ids: form.serviceId ? [form.serviceId] : null,
      countries: like && form.countries.length ? form.countries : null,
      industries: like && form.industries.length ? form.industries : null,
      employees_min: like ? form.employeesMin : null,
      employees_max: like ? form.employeesMax : null,
    },
  }
  // New companies come from news, so only the topic rule brings them in; it then skips weak hints and,
  // like any rule that runs over the whole market, sends a daily digest (backend ТЗ B5).
  const fromNews = like && form.newCompanies
  const name = form.name.trim()
  const bodies: AlertRuleInExtra[] = []
  if (form.topics.length) {
    const categories = [
      ...new Set(
        TOPIC_CARDS.filter((card) => form.topics.includes(card.id)).flatMap(
          (card) => card.trends
        )
      ),
    ]
    bodies.push({
      ...base,
      ...(fromNews
        ? {
            email_frequency: "daily" as const,
            scope: { ...base.scope, include_new_companies: true },
          }
        : {}),
      name,
      trigger: {
        kind: "signal",
        categories,
        min_strength: form.strongOnly ? "strong" : fromNews ? "moderate" : null,
        polarity: null,
      },
    })
  }
  if (form.becomesHot)
    bodies.push({ ...base, name, trigger: { kind: "tier", tier_to: TIER_HOT } })
  if (form.hiringSpike)
    bodies.push({
      ...base,
      name,
      trigger: {
        kind: "jobs_threshold",
        jobs_min: form.jobsMin,
        jobs_window_h: JOBS_WINDOW_H,
      },
    })
  return bodies
}

/** "Cyber attacks · all companies": a name from the choices, when the user has not typed one. */
export function suggestedName(
  form: RuleForm,
  companyName: (id: string) => string
) {
  const what: string[] = []
  const topics = TOPIC_CARDS.filter((card) => form.topics.includes(card.id))
  if (topics.length === TOPIC_CARDS.length) what.push("Anything new")
  else if (topics.length > 2)
    what.push(
      `${topics
        .slice(0, 2)
        .map((card) => card.title)
        .join(", ")} and ${topics.length - 2} more`
    )
  else what.push(...topics.map((card) => card.title))
  if (form.becomesHot) what.push("A lead becomes Hot")
  if (form.hiringSpike)
    what.push(`Hiring spike: ${form.jobsMin}+ jobs in a day`)
  const where =
    form.companyMode === "watched"
      ? "companies I watch"
      : form.companyMode === "like"
        ? form.newCompanies
          ? "companies like my ideal customer, new ones too"
          : "companies like my ideal customer"
        : form.companyMode === "specific"
          ? form.companyIds.length === 1
            ? companyName(form.companyIds[0])
            : `${form.companyIds.length} companies`
          : "all companies"
  return `${what.join(", ") || "New auto signal"} · ${where}`.slice(0, 255)
}

/** A one-click company watch: signals about exactly one company, no other condition. */
export function isWatchRule(rule: AlertRuleOut) {
  const { trigger, scope } = rule
  return (
    trigger.kind === "signal" &&
    scope.company_ids?.length === 1 &&
    !trigger.levels &&
    !trigger.categories?.length &&
    !trigger.min_strength
  )
}

/** The companies the user watches: one watch rule each. */
export function watchedCompanyIds(rules: AlertRuleOut[]) {
  return rules
    .filter((rule) => isWatchRule(rule) && rule.is_active)
    .map((rule) => rule.scope.company_ids?.[0] ?? "")
    .filter(Boolean)
}
