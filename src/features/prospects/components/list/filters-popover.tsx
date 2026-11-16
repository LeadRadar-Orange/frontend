import { FunnelIcon } from "@phosphor-icons/react"
import { useEffect, useState, type ReactNode } from "react"

import type { AnalyzedWithin } from "@/api/extra"
import type { Strength, TrendKind } from "@/api/generated/model"
import { IndustryFilter } from "@/components/filters/industry-filter"
import { MarketFilter } from "@/components/filters/market-filter"
import {
  TemperaturePicker,
  TrendPicker,
} from "@/components/search/trend-picker"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { prospectsCopy } from "@/features/prospects/copy"
import { MinPriorityFilter } from "@/features/prospects/components/list/min-priority-filter"
import {
  hasRefinements,
  MAX_LAST_ANALYSES,
  type FromAnalysis,
  type ProspectFilters,
} from "@/features/prospects/lib/params"

export type FilterActions = {
  setCountries: (codes: string[]) => void
  setIndustries: (ids: string[]) => void
  setOnlyNew: (onlyNew: boolean) => void
  setWatched: (watched: boolean) => void
  setMinPriority: (min: number) => void
  setTrends: (trends: TrendKind[]) => void
  setTemperature: (temperature: Strength | null) => void
  setDisqualified: (only: boolean) => void
  setFrom: (from: FromAnalysis) => void
  clearFilters: () => void
}

function Section({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-2 border-b border-subtle px-4 py-3.5 last:border-b-0">
      <div className="flex flex-col gap-0.5">
        <h3 className="m-0 text-[13px] font-semibold">{title}</h3>
        {hint ? (
          <p className="m-0 text-xs leading-snug text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  )
}

function CheckRow({
  checked,
  onChange,
  label,
  tip,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  tip: string
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm">
      <Checkbox
        checked={checked}
        onCheckedChange={(next) => onChange(next)}
        className="mt-0.5"
      />
      <span className="flex flex-col">
        <span>{label}</span>
        <span className="text-xs leading-snug text-muted-foreground">
          {tip}
        </span>
      </span>
    </label>
  )
}

/** "From analysis" as a select value: any, this run, last N, today, this week. */
function fromValue(from: FromAnalysis) {
  switch (from.kind) {
    case "none":
      return "any"
    case "run":
      return "run"
    case "last":
      return `last:${from.count}`
    case "within":
      return from.within
  }
}

function parseFrom(value: string, current: FromAnalysis): FromAnalysis {
  if (value === "run") return current
  if (value === "today" || value === "week")
    return { kind: "within", within: value as AnalyzedWithin }
  if (value.startsWith("last:"))
    return { kind: "last", count: Number(value.slice(5)) }
  return { kind: "none" }
}

/** Everything that narrows the list, in one dropdown; the search box stays outside. */
export function FiltersPopover({
  filters,
  actions,
  initiallyOpen,
  onOpened,
}: {
  filters: ProspectFilters
  actions: FilterActions
  /** `?filters=1` from the old New search address opens the dropdown once. */
  initiallyOpen: boolean
  onOpened: () => void
}) {
  const [open, setOpen] = useState(initiallyOpen)
  useEffect(() => {
    if (initiallyOpen) onOpened()
  }, [initiallyOpen, onOpened])

  const active = hasRefinements(filters) || filters.tier === "disqualified"
  const fromItems = [
    { value: "any", label: prospectsCopy.fromAny },
    ...(filters.from.kind === "run"
      ? [{ value: "run", label: prospectsCopy.fromThisRun }]
      : []),
    ...Array.from({ length: MAX_LAST_ANALYSES }, (_, index) => ({
      value: `last:${index + 1}`,
      label: prospectsCopy.fromLast(index + 1),
    })),
    { value: "today", label: prospectsCopy.fromToday },
    { value: "week", label: prospectsCopy.fromWeek },
  ]

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant={active ? "black" : "outline"}
            aria-label={prospectsCopy.filtersOpen}
          />
        }
      >
        <FunnelIcon weight="bold" aria-hidden="true" />
        {prospectsCopy.filters}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="max-h-[80vh] w-[460px] max-w-[calc(100vw-32px)] overflow-y-auto p-0"
      >
        <div className="flex flex-col gap-0.5 border-b border-border px-4 py-3">
          <span className="text-sm font-bold">
            {prospectsCopy.filtersTitle}
          </span>
          <span className="text-xs text-muted-foreground">
            {prospectsCopy.filtersSubtitle}
          </span>
        </div>
        <Section
          title={prospectsCopy.signalsSection}
          hint={prospectsCopy.signalsHint}
        >
          <TrendPicker
            value={filters.trends}
            onChange={actions.setTrends}
            label={prospectsCopy.signalsSection}
            size="sm"
          />
          {filters.trends.length ? (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">
                {prospectsCopy.temperatureLabel}
              </span>
              <TemperaturePicker
                value={filters.temperature}
                onChange={actions.setTemperature}
              />
            </div>
          ) : null}
        </Section>
        <Section title={`${prospectsCopy.market} & ${prospectsCopy.industry}`}>
          <div className="flex flex-wrap gap-2">
            <MarketFilter
              selected={filters.countries}
              onChange={actions.setCountries}
            />
            <IndustryFilter
              selected={filters.industries}
              onChange={actions.setIndustries}
            />
          </div>
        </Section>
        <Section
          title={prospectsCopy.fromSection}
          hint={prospectsCopy.fromHint}
        >
          <Select
            items={fromItems}
            value={fromValue(filters.from)}
            onValueChange={(value) => {
              if (typeof value === "string")
                actions.setFrom(parseFrom(value, filters.from))
            }}
          >
            <SelectTrigger
              aria-label={prospectsCopy.fromSection}
              className="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {fromItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Section>
        <Section title={prospectsCopy.moreSection}>
          <CheckRow
            checked={filters.onlyNew}
            onChange={actions.setOnlyNew}
            label={prospectsCopy.newThisWeek}
            tip={prospectsCopy.newThisWeekTip}
          />
          <CheckRow
            checked={filters.watched}
            onChange={actions.setWatched}
            label={prospectsCopy.watchedOnly}
            tip={prospectsCopy.watchedOnlyTip}
          />
          <CheckRow
            checked={filters.tier === "disqualified"}
            onChange={actions.setDisqualified}
            label={prospectsCopy.disqualifiedOnly}
            tip={prospectsCopy.disqualifiedOnlyTip}
          />
          <MinPriorityFilter
            value={filters.minPriority}
            disabled={filters.tier === "disqualified"}
            onCommit={actions.setMinPriority}
          />
        </Section>
        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2.5">
          <Button
            variant="ghost"
            size="sm"
            disabled={!active}
            onClick={actions.clearFilters}
          >
            {prospectsCopy.clearFilters}
          </Button>
          <Button size="sm" onClick={() => setOpen(false)}>
            {prospectsCopy.done}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
