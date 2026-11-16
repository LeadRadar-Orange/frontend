import type { MouseEvent } from "react"
import { Link, useNavigate } from "react-router"

import {
  hookOf,
  isAnalyzing,
  type LeadRow as LeadRowData,
  type ScoreSummaryExtra,
} from "@/api/extra"
import { CompanyLogo } from "@/components/common/company-logo"
import { NewBadge } from "@/components/common/chips"
import { ReasonList } from "@/components/common/reasons"
import { TierBadge } from "@/components/common/tier"
import { TrendChips } from "@/components/common/trends"
import { WatchButton } from "@/components/common/watch-button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { TableCell, TableRow } from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { withService } from "@/hooks/use-current-service"
import { useLabels } from "@/hooks/use-labels"
import { formatDateTime, score } from "@/lib/format"
import { runStages } from "@/lib/labels"
import { prospectsCopy } from "@/features/prospects/copy"
import { FlagChip } from "@/features/prospects/components/list/flag-chip"
import { rowMeta } from "@/features/prospects/lib/format"

// The pipeline without "done": the row shows step n of 7 while the company is analyzed.
const steps = runStages.filter((stage) => stage !== "done")

function Analyzing({
  queued,
  stage,
}: {
  queued: boolean
  stage: string | null | undefined
}) {
  const label = useLabels()
  const index = stage ? steps.indexOf(stage as (typeof steps)[number]) : -1
  const step = index + 1
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            tabIndex={0}
            role="status"
            className="inline-flex w-[150px] flex-col gap-1.5 text-[13px] font-semibold text-text-secondary"
          />
        }
      >
        <span className="inline-flex items-center gap-2">
          <Spinner className="size-4" />
          {queued ? prospectsCopy.analyzingQueued : prospectsCopy.analyzing}
        </span>
        {step > 0 ? (
          <>
            <Progress
              value={Math.round((100 * (step - 0.5)) / steps.length)}
              aria-label={prospectsCopy.analyzingStep(
                step,
                steps.length,
                label("stages", stage)
              )}
            />
            <span className="truncate text-xs font-normal text-muted-foreground">
              {prospectsCopy.analyzingStep(
                step,
                steps.length,
                label("stages", stage)
              )}
            </span>
          </>
        ) : null}
      </TooltipTrigger>
      <TooltipContent>{prospectsCopy.analyzingHint}</TooltipContent>
    </Tooltip>
  )
}

export function LeadRow({
  lead,
  rank,
  serviceId,
  industryLabel,
}: {
  lead: LeadRowData
  rank: number
  serviceId: string
  industryLabel: (id: string) => string
}) {
  const navigate = useNavigate()
  const { company, score: scores } = lead
  const href = withService(`/companies/${company.id}`, serviceId)
  const analyzing = isAnalyzing(lead)
  const hook = hookOf(scores as ScoreSummaryExtra | null)

  // The whole row opens the company; the name is the real link for keyboard and middle-click.
  const openRow = (event: MouseEvent<HTMLTableRowElement>) => {
    if (event.target instanceof Element && event.target.closest("a, button"))
      return
    if (window.getSelection()?.toString()) return
    void navigate(href)
  }

  return (
    <TableRow
      onClick={openRow}
      data-analyzing={analyzing || undefined}
      className="cursor-pointer data-analyzing:bg-primary-surface-subtle"
    >
      <TableCell className="pt-3.5 pr-0 pl-4 font-mono text-[13px] text-muted-foreground">
        {analyzing ? "" : rank}
      </TableCell>
      <TableCell className="px-0">
        <div className="flex items-start gap-2.5 pr-3">
          <CompanyLogo
            name={company.name}
            domain={company.domain}
            logoUrl={company.logo_url}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex items-start gap-1">
              <Link
                to={href}
                className="min-w-0 rounded-[2px] text-sm leading-tight font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {company.name}
              </Link>
              {company.hubspot_synced_at ? (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <span
                        tabIndex={0}
                        className="shrink-0 rounded bg-[#ff7a59] px-1 text-[10px] leading-4 font-bold text-white"
                      />
                    }
                  >
                    HS
                  </TooltipTrigger>
                  <TooltipContent>
                    {prospectsCopy.inHubspot} ·{" "}
                    {formatDateTime(company.hubspot_synced_at)}
                  </TooltipContent>
                </Tooltip>
              ) : null}
            </span>
            <span
              className="text-xs leading-tight text-muted-foreground"
              title={
                company.industry_ids.length > 1
                  ? company.industry_ids.map(industryLabel).join(", ")
                  : undefined
              }
            >
              {rowMeta(company, industryLabel)}
            </span>
            <FlagChip flags={lead.flags} />
          </div>
        </div>
      </TableCell>
      <TableCell className="px-0">
        {analyzing || !scores ? (
          <Analyzing
            queued={lead.analysis_status === "queued"}
            stage={lead.analysis_stage}
          />
        ) : (
          <div className="flex flex-col gap-1">
            <span className="font-mono text-[22px] leading-none font-semibold">
              {score(scores.priority)}
            </span>
            <TierBadge tier={scores.tier} />
          </div>
        )}
      </TableCell>
      <TableCell className="pr-3 pl-0">
        {lead.trends.length ? (
          <TrendChips trends={lead.trends} max={3} />
        ) : (
          <span className="text-[13px] text-muted-foreground">
            {analyzing ? "" : prospectsCopy.noSignals}
          </span>
        )}
      </TableCell>
      <TableCell className="pr-3 pl-0">
        {hook ? (
          <p
            className="m-0 line-clamp-2 text-[13px] leading-[1.35] text-foreground"
            title={hook}
          >
            {hook}
          </p>
        ) : lead.top_reasons.length || scores?.disqualified ? (
          <ReasonList
            reasons={lead.top_reasons}
            max={1}
            excludedBy={scores?.disqualified ? lead.flags : undefined}
          />
        ) : (
          <span className="text-[13px] text-muted-foreground">
            {analyzing ? "" : "—"}
          </span>
        )}
      </TableCell>
      <TableCell className="pr-2 pl-0">
        <div className="flex flex-col items-end gap-1">
          <span className="font-mono text-[15px] font-semibold">
            {analyzing && !lead.signals_count ? "" : lead.signals_count}
          </span>
          {lead.new_signals_7d > 0 ? (
            <NewBadge count={lead.new_signals_7d} />
          ) : null}
        </div>
      </TableCell>
      <TableCell className="pr-3 pl-0 text-right">
        <WatchButton
          variant="icon"
          companyId={company.id}
          companyName={company.name}
          watched={lead.watched}
          className="-my-1"
        />
      </TableCell>
    </TableRow>
  )
}

export function LeadRowSkeleton() {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell className="pt-4 pr-0 pl-4">
        <Skeleton className="h-3 w-4" />
      </TableCell>
      <TableCell className="px-0">
        <div className="flex items-start gap-2.5 pr-3">
          <Skeleton className="size-8 shrink-0 rounded-sm" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-3 w-44 max-w-full" />
          </div>
        </div>
      </TableCell>
      <TableCell className="px-0">
        <div className="flex flex-col gap-1">
          <Skeleton className="h-[22px] w-8" />
          <Skeleton className="h-5 w-12" />
        </div>
      </TableCell>
      <TableCell className="pr-3 pl-0">
        <div className="flex gap-1.5">
          <Skeleton className="h-4 w-16 rounded-full" />
          <Skeleton className="h-4 w-20 rounded-full" />
        </div>
      </TableCell>
      <TableCell className="pr-3 pl-0">
        <Skeleton className="h-3 w-4/5" />
      </TableCell>
      <TableCell className="pr-2 pl-0">
        <Skeleton className="ml-auto h-4 w-5" />
      </TableCell>
      <TableCell className="pr-3 pl-0">
        <Skeleton className="ml-auto size-7 rounded-sm" />
      </TableCell>
    </TableRow>
  )
}
