import { useGetCountries } from "@/api/generated/meta/meta"
import { useIndustryLabel } from "@/hooks/use-industry-label"
import { describeSearch, type LeadSearch } from "@/lib/lead-search"
import { prospectsCopy } from "@/features/prospects/copy"

/** "Why you see these leads": the active search in one plain sentence. */
export function SearchSummary({
  search,
  serviceName,
  shown,
  total,
}: {
  search: LeadSearch
  serviceName: string
  shown: number | undefined
  total: number | undefined
}) {
  const industryLabel = useIndustryLabel()
  const countries = useGetCountries({
    query: { staleTime: Infinity, gcTime: Infinity },
  })
  const parts = describeSearch(search, {
    country: (code) =>
      countries.data?.find((country) => country.code === code)?.name ?? code,
    industry: industryLabel,
  })

  return (
    <p className="m-0 text-[13px] leading-normal text-muted-foreground">
      <span className="font-semibold text-foreground">{prospectsCopy.why}</span>{" "}
      {parts.length ? parts.join(" · ") : prospectsCopy.allLeads} —{" "}
      {serviceName}
      {total !== undefined && shown !== undefined
        ? ` · ${prospectsCopy.showing(shown, total)}`
        : null}
    </p>
  )
}
