import { FireIcon } from "@phosphor-icons/react"
import { format } from "date-fns"
import { cn } from "cn"

import type { Strength, TrendOut } from "@/api/generated/model"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  temperatureIcons,
  temperatureInk,
  temperatureTones,
  trendIcons,
} from "@/components/common/trend-style"
import { temperatureLabels, trendLabels, trendWhy } from "@/lib/labels"

/** "🔥 Hot", "🌡 Medium", "❄ Cold": how strong one signal is, never colour alone. */
export function TemperatureBadge({
  strength,
  size = "sm",
  className,
}: {
  strength: Strength
  size?: "sm" | "md"
  className?: string
}) {
  const Glyph = temperatureIcons[strength]
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1 rounded-full border font-semibold whitespace-nowrap text-foreground",
        size === "sm" ? "px-1.5 py-px text-2xs" : "px-2 py-0.5 text-xs",
        temperatureTones[strength],
        className
      )}
    >
      <Glyph
        size={size === "sm" ? 11 : 13}
        weight="fill"
        aria-hidden="true"
        className={temperatureInk[strength]}
      />
      {temperatureLabels[strength]}
    </span>
  )
}

function trendTooltip(trend: TrendOut) {
  const parts = [
    `${trendLabels[trend.kind]}: ${trend.count} ${trend.count === 1 ? "signal" : "signals"}`,
  ]
  if (trend.strength) parts.push(`${temperatureLabels[trend.strength]}`)
  if (trend.latest_at)
    parts.push(`latest ${format(new Date(trend.latest_at), "d MMM yyyy")}`)
  return parts.join(" · ")
}

/** One trend of a company: icon, name, count and temperature, with why it matters on hover. */
export function TrendChip({
  trend,
  className,
}: {
  trend: TrendOut
  className?: string
}) {
  const Glyph = trendIcons[trend.kind]
  const tone = trend.strength
    ? temperatureTones[trend.strength]
    : "border-border bg-muted"
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            tabIndex={0}
            className={cn(
              "inline-flex w-fit shrink-0 items-center gap-1 rounded-full border px-1.5 py-px text-2xs font-semibold whitespace-nowrap text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              tone,
              className
            )}
          />
        }
      >
        <Glyph size={12} weight="bold" aria-hidden="true" />
        {trendLabels[trend.kind]}
        {trend.count > 1 ? (
          <span className="font-mono font-normal">×{trend.count}</span>
        ) : null}
        {trend.strength === "strong" ? (
          <FireIcon
            size={11}
            weight="fill"
            className="text-link-hover"
            aria-label="Hot"
          />
        ) : null}
      </TooltipTrigger>
      <TooltipContent className="flex-col items-start gap-1">
        <span className="font-semibold">{trendTooltip(trend)}</span>
        <span>{trendWhy[trend.kind]}</span>
      </TooltipContent>
    </Tooltip>
  )
}

/** The trends of a lead in a row or a card; the rest folds into "+n". */
export function TrendChips({
  trends,
  max = 3,
  className,
}: {
  trends: TrendOut[]
  max?: number
  className?: string
}) {
  if (!trends.length) return null
  const shown = trends.slice(0, max)
  const rest = trends.slice(max)
  return (
    <span className={cn("flex flex-wrap items-center gap-1", className)}>
      {shown.map((trend) => (
        <TrendChip key={trend.kind} trend={trend} />
      ))}
      {rest.length ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <span
                tabIndex={0}
                className="rounded-full px-1 text-2xs font-semibold text-muted-foreground outline-none focus-visible:outline-2 focus-visible:outline-ring"
              />
            }
          >
            +{rest.length}
          </TooltipTrigger>
          <TooltipContent className="flex-col items-start">
            {rest.map((trend) => (
              <span key={trend.kind}>{trendTooltip(trend)}</span>
            ))}
          </TooltipContent>
        </Tooltip>
      ) : null}
    </span>
  )
}
