/**
 * Small helpers over the generated lead, company and run models: which rows are still being analyzed,
 * which have a score, and the fields the backend does not send yet (the mock serves all of them).
 *
 * "Backend ТЗ B1–B5" below is the spec for Watch, the signal in the inbox, the lead Hook, auto-watch and
 * auto signals from the news. The backend ships these fields now; the names below are kept as aliases of
 * the generated models so callers stay unchanged.
 */
import type {
  AlertRuleIn,
  AlertRuleOut,
  CompanyOrigin,
  CompanyOut,
  HubSpotPushOut,
  LeadCardScore,
  LeadListItem,
  ListCompaniesParams,
  ListLeadsAnalyzedWithin,
  NotificationOut,
  NotificationSignal,
  NotificationTierChange,
  OutreachJobOut,
  RulePreviewOut,
  RuleScope,
  RunOut,
  ScoreSummary,
} from "@/api/generated/model"

export type LeadRow = LeadListItem
export type CompanyRow = CompanyOut
export type RunRow = RunOut
export type AnalysisStatus = NonNullable<LeadListItem["analysis_status"]>
export type AnalyzedWithin = NonNullable<ListLeadsAnalyzedWithin>
export type LeadState = NonNullable<CompanyOut["lead_state"]>

/** GET /companies `origin=` (one or more of manual, csv, discovery, news). */
export type ListCompaniesExtraParams = ListCompaniesParams

/** B5: companies an auto signal found in the news are added with `origin = news`. */
export type CompanyOriginExtra = CompanyOrigin

// --- B2: the signal behind a notification ---------------------------------------------------------------

export type { NotificationSignal, NotificationTierChange }

export type NotificationRow = NotificationOut

export const notificationRows = (rows: NotificationOut[] | undefined) => rows

// --- B3: the lead Hook ----------------------------------------------------------------------------------

/** "Why them, and why this score" in one or two AI sentences; null until written or when it failed the check. */
export type HookFields = Pick<ScoreSummary, "hook" | "hook_signal_ids">

export type ScoreSummaryExtra = ScoreSummary
export type LeadCardScoreExtra = LeadCardScore

export const hookOf = (score: Partial<HookFields> | null | undefined) =>
  score?.hook?.trim() || null

// --- B4: auto-watch -------------------------------------------------------------------------------------

/** `true`: the action also started watching the company for the current user. */
export type AutoWatched = { auto_watched?: boolean }
export type HubSpotPushOutExtra = HubSpotPushOut
export type OutreachJobOutExtra = OutreachJobOut

// --- B5: auto signals from the news ---------------------------------------------------------------------

export type RuleScopeExtra = RuleScope
export type AlertRuleInExtra = AlertRuleIn
export type AlertRuleOutExtra = AlertRuleOut
/** `new_companies` is null for a rule that does not bring in companies from the news. */
export type RulePreviewOutExtra = RulePreviewOut

export const isAnalyzing = (row: Pick<LeadRow, "analysis_status">) =>
  row.analysis_status === "queued" || row.analysis_status === "running"

/** A lead row that has a score (and therefore a service): everything except rows still being analyzed. */
export type ScoredLead<T extends { score: unknown; service_id: unknown }> =
  T & {
    score: ScoreSummary
    service_id: string
  }

export function isScoredLead<
  T extends { score: ScoreSummary | null; service_id: string | null },
>(lead: T): lead is ScoredLead<T> {
  return lead.score !== null && lead.service_id !== null
}

export const isCompanyAnalyzing = (
  company: Pick<CompanyRow, "last_run_status">
) => company.last_run_status === "running"
