import { useMemo } from "react"

import { useGetCountries, useGetIndustries } from "@/api/generated/meta/meta"
import { intlCountryName } from "@/lib/countries"

const forever = { query: { staleTime: Infinity } }

/** Country and industry names. The backend caches both lists per process, so the client keeps them forever. */
export function useCatalog() {
  const countries = useGetCountries(forever)
  const industries = useGetIndustries(forever)

  const countryNames = useMemo(
    () =>
      new Map(
        (countries.data ?? []).map((country) => [country.code, country.name])
      ),
    [countries.data]
  )
  const industryLabels = useMemo(
    () =>
      new Map(
        (industries.data ?? []).map((industry) => [industry.id, industry.label])
      ),
    [industries.data]
  )

  return {
    countries: countries.data ?? [],
    industries: industries.data ?? [],
    industryLabel: (id: string) => industryLabels.get(id) ?? id,
    // The catalog has 20 countries while the ICP may use any ISO code (BG, HR, CY…): Intl names the rest.
    countryName: (code: string) =>
      countryNames.get(code) ?? intlCountryName(code) ?? code,
    isLoading: countries.isLoading || industries.isLoading,
    error:
      (countries.data ? null : countries.error) ??
      (industries.data ? null : industries.error),
    refetch: () => {
      if (countries.error) void countries.refetch()
      if (industries.error) void industries.refetch()
    },
  }
}

export type Catalog = ReturnType<typeof useCatalog>
