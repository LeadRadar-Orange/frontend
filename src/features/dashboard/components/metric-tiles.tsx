import type { DashboardOut, UsageOut } from "@/api/generated/model"
import { Skeleton } from "@/components/ui/skeleton"
import { formatNumber } from "@/lib/format"

import { tilesFrom } from "../lib/tiles"

export function MetricTiles({
  data,
  usage,
}: {
  data: DashboardOut | undefined
  usage: UsageOut | undefined
}) {
  if (!data) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-hidden>
        {Array.from({ length: 7 }, (_, index) => (
          <Skeleton key={index} className="h-[108px] rounded-lg" />
        ))}
      </div>
    )
  }
  return (
    <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-4">
      {tilesFrom(data, usage).map((tile) => (
        <li
          key={tile.key}
          className="flex flex-col gap-1 rounded-lg border border-border bg-card p-4"
        >
          <span className="text-[13px] font-semibold text-muted-foreground">
            {tile.title}
          </span>
          <span
            className="font-mono text-[32px] leading-none font-semibold"
            data-testid={`tile-${tile.key}`}
          >
            {formatNumber(tile.value)}
          </span>
          <span className="text-xs leading-snug text-text-secondary">
            {tile.meaning}
          </span>
        </li>
      ))}
    </ul>
  )
}
