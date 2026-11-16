import type { LeadDetail, Polarity } from "@/api/generated/model"

/** The questions of one polarity that found something: buying signals (positive) or blockers (negative). */
export function groupsOf(detail: LeadDetail, polarity: Polarity) {
  return detail.signals_by_question.filter(
    (group) => group.question.polarity === polarity && group.signals.length
  )
}

export function countOf(detail: LeadDetail, polarity: Polarity) {
  return groupsOf(detail, polarity).reduce(
    (total, group) => total + group.signals.length,
    0
  )
}
