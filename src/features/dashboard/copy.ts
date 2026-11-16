import type { RunKind, RunStatus } from "@/api/generated/model"

export type Period = "today" | "week" | "month"

export const periods: Period[] = ["today", "week", "month"]

export const parsePeriod = (value: string | null): Period =>
  periods.find((period) => period === value) ?? "week"

export const dashboardCopy = {
  title: "Dashboard",
  subtitle: "What LeadRadar did for you and what happened at your companies.",
  periodLabel: "Period",
  periodNames: {
    today: "Today",
    week: "This week",
    month: "This month",
  } satisfies Record<Period, string>,
  loadError: "Could not load the dashboard.",
  tryAgain: "Try again",

  tiles: {
    analyzed: {
      title: "Companies analyzed",
      meaning: "Companies we read and ranked in this period",
    },
    newHot: {
      title: "Hot leads (new)",
      meaning: "Companies that became Hot · contact now",
    },
    signals: {
      title: "Signals found",
      meaning: "Things we found happening at your companies",
    },
    notifications: {
      title: "Auto signals sent",
      meaning: "Alerts we sent you in the app or by e-mail",
    },
    hubspot: {
      title: "Sent to HubSpot",
      meaning: "Leads your team pushed to the CRM",
    },
    drafts: {
      title: "Outreach drafts",
      meaning: "E-mails and messages we drafted for you",
    },
    ai: {
      title: "AI usage today",
      meaning: (cacheHits: number) =>
        cacheHits
          ? `AI calls in the last 24 hours, ${cacheHits} answered from memory`
          : "AI calls in the last 24 hours",
    },
  },

  runs: {
    title: "Recent analyses",
    subtitle: "Every time we read your companies, newest first.",
    empty:
      "No analysis yet. Tick companies on the Companies page and press Analyze.",
    viewLeads: "View leads",
    running: (done: number, total: number) =>
      `${done} of ${total} companies done`,
    companies: (count: number) =>
      `${count} ${count === 1 ? "company" : "companies"}`,
    outcome: (done: number, failed: number, paused: number) =>
      [
        `${done} done`,
        failed ? `${failed} failed` : null,
        paused ? `${paused} paused` : null,
      ]
        .filter(Boolean)
        .join(", "),
    duration: (ms: number) =>
      ms < 60_000
        ? `${Math.max(1, Math.round(ms / 1000))} s`
        : `${Math.round(ms / 60_000)} min`,
  },

  feed: {
    title: "What happened",
    subtitle:
      "New signals, lead status changes, finished analyses and settings changes.",
    panels: {
      signal: "Signals",
      tierUp: "Moved up",
      tierFlat: "Status changed",
      run: "Analyses",
      crm: "HubSpot",
      feedback: "Reviews",
      config: "Settings",
    },
    empty: "Nothing happened in this period yet.",
    today: "Today",
    yesterday: "Yesterday",
    open: "Open",
  },
} as const

export const runKindNames: Record<RunKind, string> = {
  analyze: "Analysis",
  refresh: "Scheduled re-check",
  discover: "Company search",
  rescore: "Re-ranking",
}

export const runStatusChips: Record<
  RunStatus,
  {
    label: string
    variant: "primary" | "success" | "warning" | "danger" | "muted"
  }
> = {
  queued: { label: "Waiting", variant: "primary" },
  running: { label: "Running", variant: "primary" },
  pending: { label: "Paused", variant: "warning" },
  succeeded: { label: "Done", variant: "success" },
  partial: { label: "Done with pauses", variant: "warning" },
  failed: { label: "Failed", variant: "danger" },
  cancelled: { label: "Cancelled", variant: "muted" },
}

export const verdictText = {
  correct: "correct",
  incorrect: "wrong",
  irrelevant: "not relevant",
  good_fit: "a good fit",
  bad_fit: "a bad fit",
} as const

export function plural(count: number, one: string, many: string) {
  return count === 1 ? one : many
}
