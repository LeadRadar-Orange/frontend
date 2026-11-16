import { useMemo } from "react"

import { useGetIndustries } from "@/api/generated/meta/meta"
import { MultiSelectFilter } from "@/components/filters/multi-select-filter"
import { useIndustryLabel } from "@/hooks/use-industry-label"

/** "Industry ▾" filter over GET /meta/industries. */
export function IndustryFilter({
  selected,
  onChange,
  label: name = "Industry",
  className,
}: {
  selected: string[]
  onChange: (ids: string[]) => void
  label?: string
  className?: string
}) {
  const industries = useGetIndustries({
    query: { staleTime: Infinity, gcTime: Infinity },
  })
  const industryLabel = useIndustryLabel()
  const options = useMemo(
    () =>
      (industries.data ?? []).map((industry) => ({
        value: industry.id,
        label: industry.label,
      })),
    [industries.data]
  )
  const label =
    selected.length === 0
      ? `${name}: All`
      : selected.length === 1
        ? `${name}: ${industryLabel(selected[0])}`
        : `${name}: ${selected.length}`

  return (
    <MultiSelectFilter
      label={label}
      searchPlaceholder="Search industries"
      heading="Industries"
      options={options}
      selected={selected}
      onChange={onChange}
      isLoading={industries.isPending}
      className={className}
    />
  )
}
