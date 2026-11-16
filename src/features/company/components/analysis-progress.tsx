import { CheckIcon, CircleNotchIcon } from "@phosphor-icons/react"
import { cn } from "cn"

import type { StageName } from "@/api/run-events"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { useLabels } from "@/hooks/use-labels"

import { analysisSteps } from "../hooks/use-reanalyze"
import type { Analysis } from "./company-actions-bar"

/** What each pipeline stage does, in the seller's words (backend core/worker/tasks.py). */
const stepWhat: Record<(typeof analysisSteps)[number], string> = {
  resolving: "Finding the website, registry entry and public contacts",
  collecting: "Reading news, job ads, reports and the website",
  indexing: "Splitting the documents into passages",
  prefiltering: "Picking the passages that answer your questions",
  extracting: "AI reads the passages and pulls out signals",
  verifying: "Checking every quote against its source",
  scoring: "Computing fit, signals, blockers and priority",
}

/** While a lead is analyzed: a bar, the stage in progress and the steps done / still to come. */
export function AnalysisProgress({ analysis }: { analysis: Analysis }) {
  const label = useLabels()
  const current = analysis.stage ?? null
  const step = analysis.step ?? 0
  const title = current
    ? `Step ${step} of ${analysisSteps.length} · ${label("stages", current)}`
    : "Waiting for a worker…"

  return (
    <Card className="gap-3" data-testid="analysis-progress">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="m-0 flex items-center gap-2 text-base font-bold">
          <CircleNotchIcon
            size={16}
            aria-hidden="true"
            className="animate-spin"
          />
          Analyzing this lead
        </h2>
        <span className="font-mono text-[13px] text-muted-foreground">
          {analysis.percent ?? 0}%
        </span>
      </div>
      <Progress value={analysis.percent ?? 0} aria-label={title} />
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold">{title}</span>
        <span className="text-[13px] leading-snug text-muted-foreground">
          {analysis.message ||
            (current
              ? stepWhat[current as keyof typeof stepWhat]
              : "The analysis starts in a few seconds.")}
        </span>
      </div>
      <ol className="m-0 grid list-none gap-1 p-0 text-[13px] sm:grid-cols-2">
        {analysisSteps.map((name, index) => {
          const done = index + 1 < step
          const active = name === (current as StageName | null)
          return (
            <li
              key={name}
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex items-center gap-2",
                done
                  ? "text-foreground"
                  : active
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-full border text-[10px]",
                  done
                    ? "border-black bg-black text-white"
                    : active
                      ? "border-black"
                      : "border-faint"
                )}
              >
                {done ? (
                  <CheckIcon size={10} weight="bold" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>
              <span className="truncate" title={stepWhat[name]}>
                {label("stages", name)}
              </span>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
