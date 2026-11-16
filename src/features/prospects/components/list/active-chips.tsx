import { useGetCountries } from "@/api/generated/meta/meta"
import { FilterChips, type FilterChip } from "@/components/common/filter-chips"
import { useIndustryLabel } from "@/hooks/use-industry-label"
import { temperatureLabels, trendLabels } from "@/lib/labels"
import { prospectsCopy } from "@/features/prospects/copy"
import type { FilterActions } from "@/features/prospects/components/list/filters-popover"
import type { ProspectFilters } from "@/features/prospects/lib/params"

function chipsOf(
  filters: ProspectFilters,
  actions: FilterActions,
  names: { country: (code: string) => string; industry: (id: string) => string }
): FilterChip[] {
  const chips: FilterChip[] = []
  for (const kind of filters.trends)
    chips.push({
      key: `trend:${kind}`,
      label: trendLabels[kind],
      remove: () =>
        actions.setTrends(filters.trends.filter((item) => item !== kind)),
    })
  if (filters.trends.length && filters.temperature)
    chips.push({
      key: "temp",
      label:
        filters.temperature === "strong"
          ? `${temperatureLabels.strong} signals only`
          : `${temperatureLabels.moderate} or hotter`,
      remove: () => actions.setTemperature(null),
    })
  for (const code of filters.countries)
    chips.push({
      key: `country:${code}`,
      label: names.country(code),
      remove: () =>
        actions.setCountries(filters.countries.filter((item) => item !== code)),
    })
  for (const id of filters.industries)
    chips.push({
      key: `industry:${id}`,
      label: names.industry(id),
      remove: () =>
        actions.setIndustries(filters.industries.filter((item) => item !== id)),
    })
  const { from } = filters
  if (from.kind === "run")
    chips.push({
      key: "from",
      label: `${prospectsCopy.fromSection}: ${prospectsCopy.fromThisRun.toLowerCase()}`,
      remove: () => actions.setFrom({ kind: "none" }),
    })
  if (from.kind === "last")
    chips.push({
      key: "from",
      label: `${prospectsCopy.fromSection}: ${prospectsCopy.fromLast(from.count).toLowerCase()}`,
      remove: () => actions.setFrom({ kind: "none" }),
    })
  if (from.kind === "within")
    chips.push({
      key: "from",
      label: `Analyzed ${from.within === "today" ? "today" : "this week"}`,
      remove: () => actions.setFrom({ kind: "none" }),
    })
  if (filters.onlyNew)
    chips.push({
      key: "new",
      label: prospectsCopy.newThisWeek,
      remove: () => actions.setOnlyNew(false),
    })
  if (filters.watched)
    chips.push({
      key: "watched",
      label: prospectsCopy.watchedOnly,
      remove: () => actions.setWatched(false),
    })
  if (filters.tier === "disqualified")
    chips.push({
      key: "dq",
      label: prospectsCopy.disqualifiedOnly,
      remove: () => actions.setDisqualified(false),
    })
  if (filters.minPriority)
    chips.push({
      key: "min",
      label: `${prospectsCopy.minPriority} ${filters.minPriority}`,
      remove: () => actions.setMinPriority(0),
    })
  return chips
}

/** The active filters as removable chips under the search row; nothing when none is active. */
export function ActiveChips({
  filters,
  actions,
}: {
  filters: ProspectFilters
  actions: FilterActions
}) {
  const industry = useIndustryLabel()
  const countries = useGetCountries({
    query: { staleTime: Infinity, gcTime: Infinity },
  })
  const chips = chipsOf(filters, actions, {
    country: (code) =>
      countries.data?.find((item) => item.code === code)?.name ?? code,
    industry,
  })
  return (
    <FilterChips
      chips={chips}
      onClear={actions.clearFilters}
      clearLabel={prospectsCopy.clearFilters}
    />
  )
}
