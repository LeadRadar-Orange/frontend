import { useMemo, useState } from "react"
import { useSearchParams } from "react-router"

import { useListActivity } from "@/api/generated/activity/activity"
import { useGetDashboard } from "@/api/generated/dashboard/dashboard"
import { useGetUsage } from "@/api/generated/meta/meta"
import { PageHeader } from "@/components/common/page-header"
import { ErrorState } from "@/components/common/states"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useCurrentService } from "@/hooks/use-current-service"
import { useMe } from "@/hooks/use-session"

import { MetricTiles } from "./components/metric-tiles"
import { RecentRuns } from "./components/recent-runs"
import { WhatHappened } from "./components/what-happened"
import { dashboardCopy, parsePeriod, periods, type Period } from "./copy"
import { buildFeed, groupByDay } from "./lib/feed"

/** `/dashboard`: today's numbers, the recent analyses and what happened, for the selected service. */
export function DashboardPage() {
  const [params, setParams] = useSearchParams()
  const period = parsePeriod(params.get("period"))
  const { serviceId } = useCurrentService()
  const { data: me } = useMe()
  const [now] = useState(() => Date.now())

  const dashboard = useGetDashboard(
    { service_id: serviceId ?? null, period },
    {
      query: {
        // A running analysis moves the numbers and its progress bar every few seconds.
        refetchInterval: (query) =>
          query.state.data?.runs.running ? 5_000 : 60_000,
      },
    }
  )
  const usage = useGetUsage({ query: { staleTime: 60_000 } })
  const since = dashboard.data?.since
  const activity = useListActivity(
    { limit: 100, since },
    { query: { enabled: !!since, refetchInterval: 60_000 } }
  )
  const days = useMemo(
    () =>
      activity.data ? groupByDay(buildFeed(activity.data), now) : undefined,
    [activity.data, now]
  )

  const setPeriod = (next: Period) =>
    setParams(
      (current) => {
        const query = new URLSearchParams(current)
        if (next === "week") query.delete("period")
        else query.set("period", next)
        return query
      },
      { replace: true }
    )

  return (
    <>
      <PageHeader
        title={dashboardCopy.title}
        subtitle={dashboardCopy.subtitle}
        className="sticky top-0 z-10"
        actions={
          <ToggleGroup
            aria-label={dashboardCopy.periodLabel}
            value={[period]}
            onValueChange={(next) => {
              const picked = next[0]
              if (picked) setPeriod(parsePeriod(String(picked)))
            }}
          >
            {periods.map((item) => (
              <ToggleGroupItem key={item} value={item}>
                {dashboardCopy.periodNames[item]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        }
      />
      <div className="flex max-w-[1200px] flex-col gap-5 px-8 py-6">
        {dashboard.error && !dashboard.data ? (
          <ErrorState
            className="rounded-lg border border-border bg-card"
            title={dashboardCopy.loadError}
            error={dashboard.error}
            onRetry={() => void dashboard.refetch()}
          />
        ) : (
          <MetricTiles data={dashboard.data} usage={usage.data} />
        )}
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <RecentRuns
            runs={dashboard.data?.recent_runs}
            now={now}
            serviceId={serviceId}
          />
          <WhatHappened
            days={days}
            error={activity.error}
            onRetry={() => void activity.refetch()}
            now={now}
            meId={me?.id}
            serviceId={serviceId}
          />
        </div>
      </div>
    </>
  )
}
