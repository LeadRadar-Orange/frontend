import type { Strength, TrendKind } from "@/api/generated/model"
import { trendIcons } from "@/components/common/trend-style"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  temperatureLabels,
  trendLabels,
  trendOrder,
  trendWhy,
} from "@/lib/labels"

/** "What should be happening at the company?": any number of trends, none = anything. */
export function TrendPicker({
  value,
  onChange,
  label = "What should be happening at the company",
  size = "default",
}: {
  value: TrendKind[]
  onChange: (value: TrendKind[]) => void
  label?: string
  size?: "default" | "sm"
}) {
  return (
    <ToggleGroup
      multiple
      aria-label={label}
      variant="outline"
      size={size}
      spacing={1.5}
      value={value}
      onValueChange={(next) =>
        onChange(trendOrder.filter((kind) => next.includes(kind)))
      }
      className="flex-wrap"
    >
      {trendOrder.map((kind) => {
        const Glyph = trendIcons[kind]
        return (
          <Tooltip key={kind}>
            <TooltipTrigger
              render={<ToggleGroupItem value={kind} className="rounded-full" />}
            >
              <Glyph weight="bold" aria-hidden="true" />
              {trendLabels[kind]}
            </TooltipTrigger>
            <TooltipContent>{trendWhy[kind]}</TooltipContent>
          </Tooltip>
        )
      })}
    </ToggleGroup>
  )
}

const ANY = "any"

const temperatureChoices: { value: Strength | typeof ANY; label: string }[] = [
  { value: ANY, label: "Any strength" },
  { value: "moderate", label: `${temperatureLabels.moderate} or hotter` },
  { value: "strong", label: `${temperatureLabels.strong} only` },
]

/** How strong the signals must be: any, medium or hotter, hot only. */
export function TemperaturePicker({
  value,
  onChange,
  label = "How strong should the signal be",
}: {
  value: Strength | null
  onChange: (value: Strength | null) => void
  label?: string
}) {
  const current = value === "weak" ? ANY : (value ?? ANY)
  return (
    <ToggleGroup
      aria-label={label}
      value={[current]}
      onValueChange={(next) => {
        const picked = next[0]
        if (!picked) return
        onChange(picked === ANY ? null : (picked as Strength))
      }}
    >
      {temperatureChoices.map((choice) => (
        <ToggleGroupItem key={choice.value} value={choice.value}>
          {choice.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
