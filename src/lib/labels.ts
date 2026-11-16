/**
 * The one place for plain-language UI copy (SPEC §1.8). Enum labels (categories, source types, stages…)
 * come from GET /meta/labels via `useLabels`; this file holds wording the API does not serve.
 */
import type {
  SourceType,
  Strength,
  Tier,
  TrendKind,
} from "@/api/generated/model"

export const metricLabels = {
  fit: "Fit",
  intent: "Buying signals",
  risk: "Blockers",
  priority: "Priority",
} as const

export const metricShortLabels = {
  fit: "Fit",
  intent: "Signals",
  risk: "Blockers",
} as const

export const metricHelp = {
  fit: "How well the company matches your ideal customer for this service",
  intent:
    "How much is happening at the company right now that points to a need; older news counts less",
  risk: "What makes a sale harder: an in-house team, a partner already in place, money trouble",
  priority:
    "Fit × Buying signals, lowered by Blockers. 0–100, higher means contact sooner",
} as const

export const tierLabels: Record<Tier, string> = {
  hot: "Hot",
  warm: "Warm",
  cold: "Cold",
  disqualified: "Disqualified",
}

export const tierChipLabels: Record<Tier, string> = {
  hot: "Hot · contact now",
  warm: "Warm · nurture",
  cold: "Cold · watch",
  disqualified: "Disqualified",
}

/** What each lead status means, for a card or a tooltip: "Hot · contact now". */
export const tierMeaning: Record<Tier, string> = {
  hot: "Strong buying signals and a good fit: call them this week.",
  warm: "Some signals or a good fit: stay in touch and watch for news.",
  cold: "Little happening right now: we keep checking for you.",
  disqualified:
    "Ruled out by one of your rules (wrong size, competitor, in-house team).",
}

export const tierOrder: Tier[] = ["hot", "warm", "cold", "disqualified"]

/** "What was scanned" names, plural (Company card and Sources tabs). */
export const sourceTypeNames: Record<SourceType, string> = {
  jobs: "Job postings",
  news: "News articles",
  website: "Company website pages",
  report: "Annual reports",
  registry: "Company registry",
  incident: "Security incidents",
  derived: "Derived from company data",
  manual: "Added by hand",
}

/** Analysis stages in order (backend pipeline). */
export const runStages = [
  "resolving",
  "collecting",
  "indexing",
  "prefiltering",
  "extracting",
  "verifying",
  "scoring",
  "done",
] as const
export type RunStage = (typeof runStages)[number]

export const roleLabels = { admin: "Admin", sales: "Sales" } as const

/** Last-resort label for an enum value the dictionary does not know: `rejected_by_user` → "Rejected by user". */
export function humanize(value: string) {
  const text = value.replace(/[_-]+/g, " ").trim()
  return text ? text[0].toUpperCase() + text.slice(1) : value
}

/** What is happening at a company, as a salesperson says it (backend leads/trends.py kinds). */
export const trendLabels: Record<TrendKind, string> = {
  hiring: "Hiring",
  layoffs: "Layoffs",
  cost_cutting: "Budget cuts",
  cyber_incident: "Cyber attack",
  leadership_change: "New leadership",
  growth: "Growth & investment",
  ai_automation: "AI & automation",
  compliance: "Compliance deadline",
  distress: "Financial trouble",
}

/** Why each trend matters for a sale: the tooltip of a trend chip. */
export const trendWhy: Record<TrendKind, string> = {
  hiring:
    "They are hiring for roles this service supports: there is budget and a team that must deliver.",
  layoffs:
    "Job cuts mean the same work with fewer people: they often bring in contractors and automation.",
  cost_cutting:
    "A savings programme needs quick, measurable wins: efficiency projects get funded.",
  cyber_incident:
    "After an attack, security budgets are approved fast and the board wants a plan.",
  leadership_change:
    "A new leader reviews vendors and starts new initiatives in the first 100 days.",
  growth:
    "Expansion or fresh money means new processes to build and budget to spend.",
  ai_automation:
    "An active AI or automation agenda is the clearest sign of an open door.",
  compliance:
    "A regulatory deadline brings a budget and a date the buyer cannot move.",
  distress:
    "Money is tight: a blocker worth knowing before you invest sales time.",
}

/** Order of trend filters and pickers: opportunities first, blockers last. */
export const trendOrder: TrendKind[] = [
  "hiring",
  "leadership_change",
  "ai_automation",
  "cost_cutting",
  "layoffs",
  "cyber_incident",
  "compliance",
  "growth",
  "distress",
]

/** Signal strength shown as temperature: weak = cold, moderate = medium, strong = hot. */
export const temperatureLabels: Record<Strength, string> = {
  weak: "Cold",
  moderate: "Medium",
  strong: "Hot",
}

export const temperatureOrder: Strength[] = ["weak", "moderate", "strong"]

/** Generic meaning of each temperature; categories refine it (GET /meta/temperature). */
export const temperatureHelp: Record<Strength, string> = {
  weak: "An early or vague hint: generic words, no specifics.",
  moderate: "A stated plan or intent, but no budget, numbers or dates.",
  strong:
    "Explicit and specific: a named program, budget, target, date, open roles or an appointed person.",
}
