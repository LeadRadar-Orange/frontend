/**
 * What an inbox item shows when opened: the signal (summary, quote with its source, why it matters) or the
 * status change (Hook, why-now lines). The backend sends it as `signal` / `tier_change` (ТЗ B2); a
 * notification sent before that has only the rendered `body`, which is read line by line instead
 * (backend core/modules/alerts/service.py render_signal / render_tier).
 */
import type { NotificationRow } from "@/api/extra"
import type { Reason, SignalVerdict, Tier } from "@/api/generated/model"

export type NotificationQuote = {
  text: string
  source: string | null
  url: string | null
  date: string | null
}

export type NotificationDetail = {
  /** The one line under the title while the item is closed. */
  gist: string | null
  quote: NotificationQuote | null
  whyItMatters: string | null
  hook: string | null
  whyNow: Reason[]
  /** "Why now: …" of an old tier notification, when there are no structured lines. */
  whyNowText: string | null
  tierChange: { from: Tier | null; to: Tier; priority: number } | null
  /** Anything else in the body (a hiring spike's counts). */
  lines: string[]
  /** For the Correct / Wrong / Not relevant buttons; null when the signal is unknown. */
  signalId: string | null
  myFeedback: SignalVerdict | null
}

const QUOTE = /^"(.+)"(?: — (.+))?$/
const WHY_MATTERS = "Why it matters: "
const WHY_NOW = "Why now: "

const sentence = (text: string) =>
  text ? text.charAt(0).toUpperCase() + text.slice(1) : text

function fromBody(row: NotificationRow) {
  const lines = row.body
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
  let quote: NotificationQuote | null = null
  let whyItMatters: string | null = null
  let whyNowText: string | null = null
  const rest: string[] = []
  for (const line of lines) {
    const match = QUOTE.exec(line)
    if (match && !quote)
      quote = {
        text: match[1],
        source: match[2] ?? null,
        url: null,
        date: null,
      }
    else if (line.startsWith(WHY_MATTERS))
      whyItMatters = sentence(line.slice(WHY_MATTERS.length))
    else if (line.startsWith(WHY_NOW)) whyNowText = line.slice(WHY_NOW.length)
    else rest.push(line)
  }
  return { quote, whyItMatters, whyNowText, rest }
}

export function notificationDetail(row: NotificationRow): NotificationDetail {
  const parsed = fromBody(row)
  const signal = row.signal ?? null
  const tier = row.tier_change ?? null

  if (row.kind === "signal") {
    const summary = signal?.summary ?? parsed.rest[0] ?? null
    return {
      gist: summary,
      quote: signal
        ? {
            text: signal.quote,
            source: signal.source_name || null,
            url: signal.source_url,
            date: signal.event_date,
          }
        : parsed.quote,
      whyItMatters: signal ? signal.why_it_matters : parsed.whyItMatters,
      hook: null,
      whyNow: [],
      whyNowText: null,
      tierChange: null,
      // The summary is the gist, shown once; the old body's first line is that same summary.
      lines: signal ? [] : parsed.rest.slice(1),
      signalId: signal?.id ?? null,
      myFeedback: signal?.my_feedback ?? null,
    }
  }

  if (row.kind === "tier") {
    const hook = tier?.hook?.trim() || null
    return {
      gist:
        hook ?? (parsed.whyNowText ? `${WHY_NOW}${parsed.whyNowText}` : null),
      quote: null,
      whyItMatters: null,
      hook,
      whyNow: tier?.why_now ?? [],
      whyNowText: tier ? null : parsed.whyNowText,
      tierChange: tier
        ? {
            from: tier.tier_before,
            to: tier.tier_after,
            priority: tier.priority,
          }
        : null,
      // Without the structured change, the "Tier warm → hot; priority …" line still says what moved.
      lines: tier ? [] : parsed.rest,
      signalId: null,
      myFeedback: null,
    }
  }

  return {
    gist: parsed.rest[0] ?? null,
    quote: parsed.quote,
    whyItMatters: parsed.whyItMatters,
    hook: null,
    whyNow: [],
    whyNowText: null,
    tierChange: null,
    lines: parsed.rest.slice(1),
    signalId: null,
    myFeedback: null,
  }
}
