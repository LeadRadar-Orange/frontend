import { useQueries } from "@tanstack/react-query"

import { getGetLeadDetailQueryOptions } from "@/api/generated/leads/leads"
import type { LeadCardScore, LeadDetail } from "@/api/generated/model"
import { useCurrentService } from "@/hooks/use-current-service"

import { isScored } from "../lib/lead-card"

export type ServiceScore = {
  id: string
  name: string
  /** null: not scored for this service; undefined: still loading. */
  score: LeadCardScore | null | undefined
}

/**
 * The company's score for every other active service ("Also scored for Cyber: 79"). There is no
 * multi-service endpoint, so the other services' cards are fetched too; a switch reuses them.
 */
export function useOtherServiceScores(
  companyId: string,
  serviceId: string | undefined,
  detail: LeadDetail | undefined
): ServiceScore[] {
  const { services } = useCurrentService()
  const others = services.filter((service) => service.id !== serviceId)
  const cards = useQueries({
    queries: others.map((service) =>
      getGetLeadDetailQueryOptions(
        companyId,
        { service_id: service.id },
        { query: { staleTime: 30_000, enabled: !!detail } }
      )
    ),
  })
  return others.map((service, index) => {
    const card = cards[index]?.data
    return {
      id: service.id,
      name: service.name,
      score: card && (isScored(card.score) ? card.score : null),
    }
  })
}
