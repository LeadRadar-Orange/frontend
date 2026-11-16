import { CaretDownIcon } from "@phosphor-icons/react"
import { cn } from "cn"
import { useState } from "react"

import { hookOf, type LeadCardScoreExtra } from "@/api/extra"
import type { LeadCardScore, LeadDetail, Polarity } from "@/api/generated/model"
import { HookNote } from "@/components/common/hook-note"
import { ReasonList } from "@/components/common/reasons"
import { ScoreBar, type Metric } from "@/components/common/score-bars"
import { TierBadge } from "@/components/common/tier"
import { Card } from "@/components/ui/card"
import { useSelectService } from "@/hooks/use-current-service"
import { score } from "@/lib/format"
import { tierMeaning } from "@/lib/labels"

import type { ServiceScore } from "../hooks/use-service-scores"
import { barMeanings, barTitles, scoreSentence } from "../lib/score-sentence"
import { countOf } from "../lib/score-evidence"
import { ScoreEvidence } from "./score-evidence"

const bars: Metric[] = ["fit", "intent", "risk"]
// Signals and Blockers open the signals behind the number; Fit comes from firmographics, not signals.
const polarityOf: Partial<Record<Metric, Polarity>> = {
  intent: "positive",
  risk: "negative",
}

function BarBody({ metric, value }: { metric: Metric; value: number }) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-2 text-[13px]">
        <span className="font-semibold">{barTitles[metric]}</span>
        <span className="font-mono text-muted-foreground">
          {score(value)}
          <span className="text-xs text-faint">/100</span>
        </span>
      </div>
      <ScoreBar value={value} metric={metric} />
    </>
  )
}

function Bar({
  metric,
  value,
  count,
  open,
  onToggle,
}: {
  metric: Metric
  value: number
  /** Signals behind the bar; undefined for Fit, which is not clickable. */
  count: number | undefined
  open: boolean
  onToggle: () => void
}) {
  if (count === undefined)
    return (
      <div className="flex min-w-0 flex-col gap-1.5">
        <BarBody metric={metric} value={value} />
        <span className="text-xs leading-snug text-muted-foreground">
          {barMeanings[metric]}
        </span>
      </div>
    )
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className={cn(
        "-m-2 flex min-w-0 cursor-pointer flex-col gap-1.5 rounded-md bg-transparent p-2 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black",
        open && "bg-muted"
      )}
    >
      <BarBody metric={metric} value={value} />
      <span className="text-xs leading-snug text-muted-foreground">
        {barMeanings[metric]}
      </span>
      <span className="flex items-center gap-1 text-xs font-semibold underline">
        {count === 0
          ? "Nothing found"
          : `${open ? "Hide" : "See"} the ${count} ${count === 1 ? "quote" : "quotes"} behind it`}
        <CaretDownIcon
          size={12}
          aria-hidden="true"
          className={cn("transition-transform", open && "rotate-180")}
        />
      </span>
    </button>
  )
}

/** "Also scored for Cyber: 79 · switch": the other services in one muted line, never tabs. */
function AlsoScored({ others }: { others: ServiceScore[] }) {
  const selectService = useSelectService()
  const scored = others.filter((item) => item.score)
  if (!scored.length) return null
  return (
    <p className="m-0 text-xs text-muted-foreground">
      {scored.map((item, index) => (
        <span key={item.id}>
          {index ? " · " : ""}
          Also scored for {item.name}: {score(item.score!.priority)}{" "}
          <button
            type="button"
            onClick={() => selectService(item.id)}
            className="cursor-pointer bg-transparent p-0 text-xs underline hover:text-link-hover"
          >
            switch
          </button>
        </span>
      ))}
    </p>
  )
}

/**
 * "Why them, and why this score": the AI Hook (ТЗ B3), or until the backend writes one, the engine's own
 * why-now lines (buying signals, one blocker, what we do not know).
 */
function WhyThem({ scoreData }: { scoreData: LeadCardScore }) {
  const hook = hookOf(scoreData as LeadCardScoreExtra)
  if (hook) return <HookNote text={hook} />
  if (!scoreData.why_now.length) return null
  return (
    <div className="flex flex-col gap-1.5" data-testid="why-now">
      <span className="text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase">
        Why now
      </span>
      <ReasonList reasons={scoreData.why_now} max={3} />
    </div>
  )
}

/**
 * ONE score for the selected service: the number, the status, one sentence, the Hook and three small bars.
 * Signals and Blockers open the signals behind them.
 */
export function ScoreStrip({
  scoreData,
  detail,
  serviceId,
  serviceName,
  others,
}: {
  scoreData: LeadCardScore
  detail: LeadDetail
  serviceId: string
  serviceName: string
  others: ServiceScore[]
}) {
  const [open, setOpen] = useState<Polarity | null>(null)
  return (
    <Card className="gap-4" data-testid="score-strip">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="flex items-baseline gap-2.5">
          <span className="font-mono text-[56px] leading-none font-semibold">
            {score(scoreData.priority)}
          </span>
          <TierBadge tier={scoreData.tier} size="lg" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="m-0 text-[15px] leading-snug font-semibold">
            {scoreSentence(scoreData)}
          </p>
          <p className="m-0 text-[13px] leading-snug text-muted-foreground">
            {tierMeaning[scoreData.tier]} Scored for {serviceName}.
          </p>
        </div>
      </div>
      <WhyThem scoreData={scoreData} />
      <div className="grid gap-5 sm:grid-cols-3">
        {bars.map((metric) => {
          const polarity = polarityOf[metric]
          return (
            <Bar
              key={metric}
              metric={metric}
              value={scoreData[metric]}
              count={polarity ? countOf(detail, polarity) : undefined}
              open={!!polarity && open === polarity}
              onToggle={() =>
                setOpen((current) =>
                  current === polarity ? null : (polarity ?? null)
                )
              }
            />
          )
        })}
      </div>
      {open ? (
        <ScoreEvidence detail={detail} serviceId={serviceId} polarity={open} />
      ) : null}
      <AlsoScored others={others} />
    </Card>
  )
}
