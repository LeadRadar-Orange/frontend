/**
 * The score strip in one sentence: "83 — Hot: strong buying signals and a perfect fit". Only words for the
 * API's numbers; nothing here recomputes a score.
 */
import type { LeadCardScore } from "@/api/generated/model"
import type { Metric } from "@/components/common/score-bars"
import { score } from "@/lib/format"
import { tierLabels } from "@/lib/labels"

const signalsWords = (intent: number) =>
  intent >= 65
    ? "strong buying signals"
    : intent >= 40
      ? "some buying signals"
      : "few buying signals yet"

const fitWords = (fit: number) =>
  fit >= 80
    ? "a perfect fit"
    : fit >= 60
      ? "a good fit"
      : fit >= 40
        ? "a partial fit"
        : "a weak fit"

export function scoreSentence(scoreData: LeadCardScore) {
  const value = score(scoreData.priority)
  if (scoreData.disqualified) {
    const rule = scoreData.rule_hits.find((hit) => hit.action === "exclude")
    return `${value} — ${tierLabels.disqualified}: ruled out${rule ? ` by your rule “${rule.name}”` : " by one of your rules"}`
  }
  const blockers = scoreData.risk >= 50 ? ", but real blockers" : ""
  return `${value} — ${tierLabels[scoreData.tier]}: ${signalsWords(scoreData.intent)} and ${fitWords(scoreData.fit)}${blockers}`
}

/** Four words under each bar. */
export const barMeanings: Record<Metric, string> = {
  fit: "Matches your ideal customer",
  intent: "Recent things happening there",
  risk: "What makes selling harder",
}

export const barTitles: Record<Metric, string> = {
  fit: "Fit",
  intent: "Signals",
  risk: "Blockers",
}
