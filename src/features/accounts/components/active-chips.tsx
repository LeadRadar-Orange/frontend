import { useGetCountries } from "@/api/generated/meta/meta"
import { FilterChips, type FilterChip } from "@/components/common/filter-chips"
import { useIndustryLabel } from "@/hooks/use-industry-label"
import {
  copy,
  leadStatusOptions,
  originLabels,
  withinOptions,
} from "@/features/accounts/copy"
import type { AccountsFilterActions } from "@/features/accounts/components/filters-popover"
import type { AccountsFilters } from "@/features/accounts/hooks/use-accounts-params"

/** The active company filters as removable chips. */
export function AccountsActiveChips({
  filters,
  actions,
}: {
  filters: AccountsFilters
  actions: AccountsFilterActions
}) {
  const industry = useIndustryLabel()
  const countries = useGetCountries({
    query: { staleTime: Infinity, gcTime: Infinity },
  })
  const chips: FilterChip[] = []
  if (filters.lead)
    chips.push({
      key: "lead",
      label: leadStatusOptions[filters.lead],
      remove: () => actions.setLead(null),
    })
  if (filters.within)
    chips.push({
      key: "within",
      label: `${copy.analyzedWithin.toLowerCase()}: ${withinOptions[filters.within].toLowerCase()}`,
      remove: () => actions.setWithin(null),
    })
  for (const code of filters.countries)
    chips.push({
      key: `country:${code}`,
      label: countries.data?.find((item) => item.code === code)?.name ?? code,
      remove: () =>
        actions.setCountries(filters.countries.filter((item) => item !== code)),
    })
  for (const id of filters.industries)
    chips.push({
      key: `industry:${id}`,
      label: industry(id),
      remove: () =>
        actions.setIndustries(filters.industries.filter((item) => item !== id)),
    })
  if (filters.origin)
    chips.push({
      key: "origin",
      label: `Added from ${originLabels[filters.origin]}`,
      remove: () => actions.setOrigin(null),
    })
  return (
    <FilterChips
      chips={chips}
      onClear={actions.clearFilters}
      clearLabel={copy.clearFilters}
    />
  )
}
