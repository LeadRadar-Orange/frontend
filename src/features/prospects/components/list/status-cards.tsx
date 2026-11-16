import type { Tier } from "@/api/generated/model"
import { TierSwatch } from "@/components/common/tier"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatNumber } from "@/lib/format"
import { tierChipLabels, tierMeaning } from "@/lib/labels"
import { prospectsCopy } from "@/features/prospects/copy"
import type {
  TierCount,
  TierKey,
} from "@/features/prospects/hooks/use-tier-counts"

const ALL = "all"
const CARDS: Exclude<TierKey, "disqualified">[] = ["hot", "warm", "cold", ALL]

function CardCount({ count }: { count: TierCount }) {
  if (count.isPending) return <Skeleton className="h-[30px] w-12" />
  return (
    <span className="font-mono text-[26px] leading-[1.15] font-semibold">
      {count.isError || count.total === undefined
        ? "—"
        : formatNumber(count.total)}
    </span>
  )
}

/**
 * Hot / Warm / Cold / All: big counters that double as the status filter, each with one line saying
 * what the status means. Counts are for the whole service and ignore the other filters.
 */
export function StatusCards({
  tier,
  counts,
  onChange,
}: {
  tier: Tier | null
  counts: Record<TierKey, TierCount>
  onChange: (tier: Tier | null) => void
}) {
  const current = tier === "disqualified" ? null : (tier ?? ALL)
  return (
    <ToggleGroup
      aria-label={prospectsCopy.tierFilterLabel}
      value={current ? [current] : []}
      // Pressing the active card again would empty the group; fall back to "All" instead.
      onValueChange={(values) => {
        const next = CARDS.find((key) => key === values[0]) ?? ALL
        onChange(next === ALL ? null : next)
      }}
      spacing={3}
      className="grid grid-cols-2 not-data-[variant=outline]:bg-transparent not-data-[variant=outline]:p-0 xl:grid-cols-4"
    >
      {CARDS.map((key) => (
        <ToggleGroupItem
          key={key}
          value={key}
          className="m-px h-auto min-w-0 flex-col items-start justify-start gap-1 rounded-lg border border-border bg-white px-4 py-3.5 text-left text-black hover:border-faint hover:text-black data-pressed:m-0 data-pressed:border-2 data-pressed:border-black data-pressed:bg-white data-pressed:font-normal hover:data-pressed:border-black"
        >
          <span className="flex items-center gap-2 text-sm font-semibold">
            {key === ALL ? null : <TierSwatch tier={key} />}
            {key === ALL ? prospectsCopy.allTiers : tierChipLabels[key]}
          </span>
          <CardCount count={counts[key]} />
          <span className="text-xs leading-snug font-normal whitespace-normal text-muted-foreground">
            {key === ALL ? prospectsCopy.allTiersMeaning : tierMeaning[key]}
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
