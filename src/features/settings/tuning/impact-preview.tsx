import { ArrowDownIcon, ArrowUpIcon } from "@phosphor-icons/react"
import { Link } from "react-router"
import { cn } from "cn"

import type { ImpactPreview, Tier } from "@/api/generated/model"
import { TierBadge } from "@/components/common/tier"
import { Spinner } from "@/components/ui/spinner"
import { tuningCopy } from "@/features/settings/tuning/copy"
import { withService } from "@/hooks/use-current-service"
import { score } from "@/lib/format"

const tiers: readonly Tier[] = ["hot", "warm", "cold", "disqualified"]

function isTier(value: string): value is Tier {
  return (tiers as readonly string[]).includes(value)
}

/** Leads that left the list: transitions whose destination is disqualified. */
function droppedCount(transitions: Record<string, number>) {
  return Object.entries(transitions).reduce((sum, [key, count]) => {
    return key.endsWith("→disqualified") ? sum + count : sum
  }, 0)
}

const { preview: copy } = tuningCopy

/** What the unsaved form would do to current leads. Nothing is stored. */
export function ImpactPreviewPanel({
  serviceId,
  preview,
  pending,
  failed,
}: {
  serviceId: string
  preview: ImpactPreview | null
  pending: boolean
  failed?: boolean
}) {
  if (!preview && !pending && !failed) return null

  const quiet =
    preview && preview.tier_changes === 0 && preview.movers.length === 0

  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-3 rounded-lg border border-border bg-card px-4 py-3"
    >
      {pending && !preview ? (
        <p className="m-0 inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner className="size-3.5" />
          {copy.checking}
        </p>
      ) : null}
      {failed && !preview ? (
        <p className="m-0 text-sm text-negative-strong">{copy.error}</p>
      ) : null}
      {preview && quiet ? (
        <p className="m-0 text-sm text-muted-foreground">{copy.empty}</p>
      ) : null}
      {preview && !quiet ? (
        <>
          <p className="m-0 text-sm font-semibold">
            {copy.up(preview.promoted)}
            <span className="px-1.5 font-normal text-muted-foreground">·</span>
            {copy.down(preview.demoted)}
            <span className="px-1.5 font-normal text-muted-foreground">·</span>
            {copy.dropped(droppedCount(preview.transitions))}
          </p>
          {Object.keys(preview.transitions).length ? (
            <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {Object.entries(preview.transitions).map(([key, count]) => {
                const [from, to] = key.split("→")
                return (
                  <li
                    key={key}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-1"
                  >
                    {from && isTier(from) ? (
                      <TierBadge tier={from} size="sm" />
                    ) : (
                      <span className="text-xs">{from}</span>
                    )}
                    <span className="text-xs text-muted-foreground">→</span>
                    {to && isTier(to) ? (
                      <TierBadge tier={to} size="sm" />
                    ) : (
                      <span className="text-xs">{to}</span>
                    )}
                    <span className="text-xs font-semibold">{count}</span>
                  </li>
                )
              })}
            </ul>
          ) : null}
          {preview.movers.length ? (
            <ul className="m-0 flex list-none flex-col p-0">
              {preview.movers.map((move) => {
                const delta = score(move.priority_delta)
                const up = delta > 0
                const down = delta < 0
                return (
                  <li
                    key={move.company_id}
                    className="flex flex-wrap items-center gap-2 border-b border-subtle py-1.5 text-sm last:border-b-0"
                  >
                    <Link
                      to={withService(
                        `/companies/${move.company_id}`,
                        serviceId
                      )}
                      className="font-semibold text-foreground no-underline hover:text-link-hover"
                    >
                      {move.company_name ?? "Company"}
                    </Link>
                    {move.tier_before ? (
                      <TierBadge tier={move.tier_before} size="sm" />
                    ) : null}
                    <span className="text-xs text-muted-foreground">→</span>
                    <TierBadge tier={move.tier_after} size="sm" />
                    <span
                      className={cn(
                        "inline-flex items-center gap-0.5 font-semibold",
                        up && "text-positive-strong",
                        down && "text-negative-strong"
                      )}
                    >
                      {up ? (
                        <ArrowUpIcon size={14} weight="bold" aria-hidden />
                      ) : null}
                      {down ? (
                        <ArrowDownIcon size={14} weight="bold" aria-hidden />
                      ) : null}
                      {up ? `+${delta}` : delta}
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </>
      ) : null}
      {preview?.requires_reanalysis ? (
        <p className="m-0 rounded-md bg-primary-surface px-3 py-2 text-sm text-foreground">
          {copy.reanalysis}
        </p>
      ) : null}
    </div>
  )
}
