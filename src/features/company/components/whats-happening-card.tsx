import { BriefcaseIcon, CaretRightIcon } from "@phosphor-icons/react"
import { format } from "date-fns"

import type {
  LeadDetail,
  QuestionRef,
  SignalItem,
  TrendKind,
  TrendOut,
} from "@/api/generated/model"
import { TemperatureBadge } from "@/components/common/trends"
import { trendIcons } from "@/components/common/trend-style"
import { Card } from "@/components/ui/card"
import { useTemperatureGuides } from "@/hooks/use-temperature-guides"
import { formatNumber } from "@/lib/format"
import { trendLabels, trendOrder, trendWhy } from "@/lib/labels"

import { useSignalFeedback } from "../hooks/use-signal-feedback"
import { SignalCard } from "./signal-card"

const rank = { weak: 1, moderate: 2, strong: 3 } as const

type Evidence = { signal: SignalItem; question: QuestionRef }

/** The card's signals by topic, strongest and newest first; signals marked wrong stay (greyed) for undo. */
function evidenceByTrend(detail: LeadDetail) {
  const byKind = new Map<TrendKind, Evidence[]>()
  for (const group of detail.signals_by_question)
    for (const signal of group.signals) {
      if (!signal.trend_kind) continue
      byKind.set(signal.trend_kind, [
        ...(byKind.get(signal.trend_kind) ?? []),
        { signal, question: group.question },
      ])
    }
  for (const items of byKind.values())
    items.sort(
      (a, b) =>
        rank[b.signal.strength] - rank[a.signal.strength] ||
        (b.signal.event_date ?? "").localeCompare(a.signal.event_date ?? "")
    )
  return byKind
}

function TrendGroup({
  trend,
  evidence,
  companyId,
  serviceId,
}: {
  trend: TrendOut
  evidence: Evidence[]
  companyId: string
  serviceId: string
}) {
  const Glyph = trendIcons[trend.kind]
  const { rate, pending } = useSignalFeedback(companyId, serviceId)
  const { guideFor } = useTemperatureGuides()
  return (
    <li className="border-b border-subtle last:border-b-0">
      <details className="group py-3 first:pt-0">
        <summary className="flex cursor-pointer list-none items-start gap-2.5 [&::-webkit-details-marker]:hidden">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted">
            <Glyph size={16} weight="bold" aria-hidden="true" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-[15px] font-semibold">
                {trendLabels[trend.kind]}
              </span>
              <span className="text-[13px] text-muted-foreground">
                {trend.count} {trend.count === 1 ? "signal" : "signals"}
                {trend.latest_at
                  ? ` · latest ${format(new Date(trend.latest_at), "d MMM yyyy")}`
                  : ""}
              </span>
              {trend.strength ? (
                <TemperatureBadge strength={trend.strength} />
              ) : null}
            </span>
            <span className="text-[13px] leading-snug text-text-secondary">
              {trendWhy[trend.kind]}
            </span>
          </span>
          <CaretRightIcon
            size={16}
            aria-hidden="true"
            className="mt-1.5 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
          />
        </summary>
        <div className="flex flex-col gap-2 pt-3 pl-[38px]">
          {evidence.length ? (
            evidence.map(({ signal, question }) => (
              <SignalCard
                key={signal.id}
                signal={signal}
                guide={guideFor(question.category)}
                pending={pending.has(signal.id)}
                onRate={(verdict) => void rate(signal, question, verdict)}
              />
            ))
          ) : (
            <p className="m-0 text-[13px] text-muted-foreground">
              No quotes to show for this topic.
            </p>
          )}
        </div>
      </details>
    </li>
  )
}

/**
 * "What's happening": the company's signals by topic, collapsed to a title, a count and why it matters;
 * open a topic for the quotes and the Correct / Wrong / Not relevant buttons.
 */
export function WhatsHappeningCard({
  detail,
  serviceId,
}: {
  detail: LeadDetail
  serviceId: string
}) {
  const byKind = evidenceByTrend(detail)
  const found = new Set(detail.trends.map((trend) => trend.kind))
  const missing = trendOrder.filter((kind) => !found.has(kind))

  return (
    <Card className="gap-3">
      <div className="flex flex-col gap-0.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="m-0 text-lg font-bold">What's happening</h2>
          {detail.jobs_open != null ? (
            <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              <BriefcaseIcon size={14} aria-hidden="true" />
              {formatNumber(detail.jobs_open)} job{" "}
              {detail.jobs_open === 1 ? "posting" : "postings"} in the last 30
              days
            </span>
          ) : null}
        </div>
        <p className="m-0 text-[13px] leading-snug text-muted-foreground">
          Open a topic to read the quotes. Mark a quote Correct, Wrong or Not
          relevant: a wrong one is dropped and the ranking updates.
        </p>
      </div>
      {detail.trends.length ? (
        <ul className="m-0 flex list-none flex-col p-0">
          {detail.trends.map((trend) => (
            <TrendGroup
              key={trend.kind}
              trend={trend}
              evidence={byKind.get(trend.kind) ?? []}
              companyId={detail.company.id}
              serviceId={serviceId}
            />
          ))}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted-foreground">
          Nothing found yet: no hiring, new boss, budget cuts or cyber news for
          this service.
        </p>
      )}
      {detail.trends.length && missing.length ? (
        <p className="m-0 text-xs leading-snug text-muted-foreground">
          Checked, nothing found:{" "}
          {missing.map((kind) => trendLabels[kind].toLowerCase()).join(", ")}.
        </p>
      ) : null}
    </Card>
  )
}
