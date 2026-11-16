import { CaretRightIcon } from "@phosphor-icons/react"
import { Link } from "react-router"

import type { LeadDetail, SourceType } from "@/api/generated/model"
import { useLabels } from "@/hooks/use-labels"

import { sourceTypePlural } from "../lib/copy"
import { sumOfSources } from "../lib/lead-card"

/** "Sources (N)", collapsed: what we read for this company, per kind, and the link to every document. */
export function SourcesSummary({
  summary,
  sourcesHref,
}: {
  summary: LeadDetail["sources_summary"]
  sourcesHref: string
}) {
  const label = useLabels()
  const rows = Object.entries(summary)
    .filter(([, count]) => count > 0)
    .sort(([, a], [, b]) => b - a)
  const name = (type: string) =>
    type in sourceTypePlural
      ? sourceTypePlural[type as SourceType]
      : label("source_types", type)

  return (
    <details className="group rounded-lg border border-border bg-card px-5 py-4">
      <summary className="flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
        <CaretRightIcon
          size={14}
          aria-hidden="true"
          className="text-muted-foreground transition-transform group-open:rotate-90"
        />
        <span className="text-base font-bold">
          Sources ({sumOfSources(summary)})
        </span>
        <span className="text-[13px] text-muted-foreground">
          What we read about this company
        </span>
      </summary>
      <div className="flex flex-col gap-3 pt-3 pl-[22px]">
        {rows.length ? (
          <div className="grid grid-cols-[minmax(0,1fr)_40px] gap-y-1.5 text-sm">
            {rows.map(([type, count]) => (
              <div key={type} className="contents">
                <span>{name(type)}</span>
                <span className="text-right font-mono">{count}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="m-0 text-[13px] text-muted-foreground">
            Nothing read yet.
          </p>
        )}
        <Link
          to={sourcesHref}
          className="text-[13px] text-foreground underline"
        >
          See every document
        </Link>
      </div>
    </details>
  )
}
