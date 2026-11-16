import { useQueries } from "@tanstack/react-query"
import { useMemo } from "react"

import { getGetCompanyQueryOptions } from "@/api/generated/accounts/accounts"
import { useListServices } from "@/api/generated/config/config"
import type { AlertRuleOut } from "@/api/generated/model"
import { useLabels } from "@/hooks/use-labels"

/** Names the rules refer to by id: categories (old rules), companies and services. */
export function useRuleNames(rules: AlertRuleOut[] | undefined) {
  const label = useLabels()
  const services = useListServices({ query: { staleTime: 5 * 60_000 } })
  const companyIds = useMemo(
    () => [
      ...new Set((rules ?? []).flatMap((rule) => rule.scope.company_ids ?? [])),
    ],
    [rules]
  )
  const companies = useQueries({
    queries: companyIds.map((id) =>
      getGetCompanyQueryOptions(id, { query: { staleTime: 5 * 60_000 } })
    ),
  })
  const companyNames = new Map(
    companies.flatMap((query) =>
      query.data ? [[query.data.id, query.data.name]] : []
    )
  )
  const serviceNames = new Map(
    (services.data ?? []).map((service) => [service.id, service.name])
  )

  return {
    category: (category: string) => label("categories", category),
    company: (id: string) => companyNames.get(id) ?? "A company",
    service: (id: string) => serviceNames.get(id) ?? "A service",
  }
}

export type RuleNameLookups = ReturnType<typeof useRuleNames>
