import { Link } from "react-router"

import type { RunOut } from "@/api/generated/model"
import { SectionCard } from "@/components/common/section-card"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { withService } from "@/hooks/use-current-service"
import { isRunActive } from "@/hooks/use-run-events"

import { dashboardCopy, runKindNames, runStatusChips } from "../copy"
import { formatClock } from "../lib/format"

const { runs: copy } = dashboardCopy

function RunRow({
  run,
  now,
  serviceId,
}: {
  run: RunOut
  now: number
  serviceId: string | undefined
}) {
  const active = isRunActive(run.status)
  const chip = runStatusChips[run.status]
  const { done, total, failed, paused } = run.progress
  const count = total || run.company_ids.length
  const details = active
    ? copy.running(done, count)
    : copy.outcome(done, failed, paused)
  const duration =
    run.duration_ms != null ? copy.duration(run.duration_ms) : null

  return (
    <li className="flex flex-col gap-2 border-b border-subtle py-3 first:pt-0 last:border-b-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <time
          dateTime={run.started_at ?? run.created_at}
          className="w-24 shrink-0 font-mono text-[13px] text-muted-foreground"
        >
          {formatClock(run.started_at ?? run.created_at, now)}
        </time>
        <span className="font-semibold">
          {runKindNames[run.kind]} · {copy.companies(count)}
        </span>
        <span className="text-[13px] text-text-secondary">{details}</span>
        {duration ? (
          <span className="text-[13px] text-muted-foreground">{duration}</span>
        ) : null}
        <Badge variant={chip.variant} size="md" className="ml-auto">
          {chip.label}
        </Badge>
        <Link
          to={withService(`/leads?run=${run.id}`, serviceId)}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {copy.viewLeads}
        </Link>
      </div>
      {active ? (
        <Progress
          value={count ? Math.round((done / count) * 100) : 0}
          aria-label={copy.running(done, count)}
        />
      ) : null}
    </li>
  )
}

/** The last analyses, newest first; a running one shows its progress and leads straight to its rows in Leads. */
export function RecentRuns({
  runs,
  now,
  serviceId,
}: {
  runs: RunOut[] | undefined
  now: number
  serviceId: string | undefined
}) {
  return (
    <SectionCard title={copy.title} subtitle={copy.subtitle}>
      {!runs ? (
        <div className="flex flex-col gap-2" aria-hidden>
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-9" />
          ))}
        </div>
      ) : runs.length === 0 ? (
        <p className="m-0 text-sm text-muted-foreground">{copy.empty}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {runs.map((run) => (
            <RunRow key={run.id} run={run} now={now} serviceId={serviceId} />
          ))}
        </ul>
      )}
    </SectionCard>
  )
}
