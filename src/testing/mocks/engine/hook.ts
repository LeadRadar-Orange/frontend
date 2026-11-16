/**
 * The lead Hook (backend ТЗ B3): one or two sentences on why this company and why this score. The backend
 * asks a small model with nothing but the score's own evidence and drops any text that cites a fact or a
 * number not in it; the mock writes the same shape from the why-now lines.
 */
import type { Reason, RuleHit } from "@/api/generated/model"

export type HookInput = {
  companyName: string
  priority: number
  disqualified: boolean
  why_now: Reason[]
  rule_hits?: RuleHit[]
}

export type Hook = { hook: string; hook_signal_ids: string[] }

/** "Hiring RPA developers" → "hiring RPA developers"; "RPA already…" stays as it is. */
const lowerFirst = (text: string) =>
  /^[A-Z][a-z]/.test(text) ? text[0].toLowerCase() + text.slice(1) : text

const trimDot = (text: string) => text.trim().replace(/[.!]+$/, "")

export function hookFor(input: HookInput): Hook {
  if (input.disqualified) {
    const rule = input.rule_hits?.find((hit) => hit.action === "exclude")
    return {
      hook: rule
        ? `Ruled out by your rule “${rule.name}”.`
        : "Ruled out by one of your rules.",
      hook_signal_ids: [],
    }
  }
  const positives = input.why_now
    .filter((reason) => reason.polarity === "positive" && reason.signal_id)
    .slice(0, 2)
  const blocker = input.why_now.find((reason) => reason.polarity === "negative")
  const outside = input.why_now.find((reason) => reason.polarity === "fit")
  const gap = input.why_now.find((reason) => reason.polarity === "data_gap")

  const why = positives.length
    ? `${input.companyName} is moving: ${positives
        .map((reason) => lowerFirst(trimDot(reason.text)))
        .join(", and ")}.`
    : `${input.companyName} looks like your ideal customer, but nothing is happening there yet.`
  const held = blocker
    ? `, not higher: ${lowerFirst(trimDot(blocker.text))}`
    : outside
      ? `, not higher: outside your ideal customer (${trimDot(outside.text.replace(/^Outside ICP:\s*/, ""))})`
      : gap
        ? `, not higher: we do not know its ${trimDot(gap.text.replace(/^Unknown:\s*/, ""))} yet`
        : positives.length > 1
          ? " on two recent, sourced signals"
          : ""
  return {
    hook: `${why} Scored ${Math.round(input.priority)}${held}.`,
    hook_signal_ids: [
      ...positives.map((reason) => reason.signal_id as string),
      ...(blocker?.signal_id ? [blocker.signal_id] : []),
    ],
  }
}
