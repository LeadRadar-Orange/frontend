import type { DashboardOut, UsageOut } from "@/api/generated/model"

import { dashboardCopy } from "../copy"

type Tile = { key: string; title: string; meaning: string; value: number }

/** The seven numbers of the period, each with a one-line meaning. */
export function tilesFrom(
  data: DashboardOut,
  usage: UsageOut | undefined
): Tile[] {
  const { tiles } = dashboardCopy
  return [
    {
      key: "analyzed",
      ...tiles.analyzed,
      value: data.companies_analyzed,
    },
    { key: "newHot", ...tiles.newHot, value: data.leads.new_hot },
    { key: "signals", ...tiles.signals, value: data.signals_found },
    {
      key: "notifications",
      ...tiles.notifications,
      value: data.notifications_sent,
    },
    { key: "hubspot", ...tiles.hubspot, value: data.hubspot_pushed },
    { key: "drafts", ...tiles.drafts, value: data.outreach_drafts },
    {
      key: "ai",
      title: tiles.ai.title,
      meaning: tiles.ai.meaning(data.llm.cache_hits),
      value: usage?.llm_calls_24h ?? data.llm.calls,
    },
  ]
}
