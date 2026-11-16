import type { ReactNode } from "react"

import type { LeadDetail, LeadService } from "@/api/generated/model"
import { withService } from "@/hooks/use-current-service"

import { AnalysisProgress } from "./components/analysis-progress"
import { CompanyActionsBar } from "./components/company-actions-bar"
import { CompanyError } from "./components/company-error"
import {
  CompanyHeader,
  CompanyHeaderFallback,
  CompanyHeaderSkeleton,
} from "./components/company-header"
import {
  LeftColumnSkeleton,
  RightColumnSkeleton,
} from "./components/company-skeletons"
import { DecisionMakersCard } from "./components/decision-makers-card"
import { NoServiceCard, NotScoredCard } from "./components/not-scored-card"
import { NotesCard } from "./components/notes-card"
import { RuleHitsNotice } from "./components/rule-hits-notice"
import { ScoreStrip } from "./components/score-strip"
import { SourcesSummary } from "./components/sources-summary"
import { WhatsHappeningCard } from "./components/whats-happening-card"
import { useCompanyCard } from "./hooks/use-company-card"
import { useReanalyze } from "./hooks/use-reanalyze"
import { useOtherServiceScores } from "./hooks/use-service-scores"
import { hasService, isScored } from "./lib/lead-card"

function PageBody({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="grid flex-1 items-start gap-6 px-8 py-6 xl:grid-cols-[minmax(0,772px)_minmax(320px,1fr)]">
      <div className="flex min-w-0 flex-col gap-5">{left}</div>
      <div className="flex min-w-0 flex-col gap-5">{right}</div>
    </div>
  )
}

/**
 * `/companies/:id`: the lead card for the service selected in the sidebar. One score strip, what is
 * happening by topic, people to contact and notes; sources collapsed at the bottom; actions pinned below.
 */
export function CompanyPage() {
  const { companyId, serviceId, card } = useCompanyCard()
  const detail = card.data
  const current = detail && !card.isPlaceholderData ? detail : undefined
  const scoreData =
    current && isScored(current.score) ? current.score : undefined
  const others = useOtherServiceScores(companyId, serviceId, current)
  const analysis = useReanalyze({
    company: detail?.company,
    serviceId,
    priority: scoreData?.priority,
  })

  if (card.error && !detail) {
    return (
      <>
        <CompanyHeaderFallback />
        <CompanyError
          error={card.error}
          companyId={companyId}
          onRetry={() => void card.refetch()}
        />
      </>
    )
  }
  if (!detail) {
    return (
      <>
        <CompanyHeaderSkeleton />
        <PageBody
          left={<LeftColumnSkeleton />}
          right={<RightColumnSkeleton />}
        />
      </>
    )
  }

  const sourcesHref = withService(`/companies/${companyId}/sources`, serviceId)
  const service: LeadService | undefined = hasService(detail.service)
    ? detail.service
    : undefined
  const body = !current ? (
    <LeftColumnSkeleton />
  ) : !service ? (
    <NoServiceCard />
  ) : scoreData ? (
    <ScoredColumn
      detail={current}
      service={service}
      others={others}
      sourcesHref={sourcesHref}
    />
  ) : (
    <NotScoredCard serviceName={service.name} analysis={analysis} />
  )
  const left = (
    <>
      {analysis.busy ? <AnalysisProgress analysis={analysis} /> : null}
      {body}
    </>
  )

  return (
    <>
      <CompanyHeader detail={detail} serviceId={serviceId} />
      <PageBody
        left={left}
        right={
          <>
            <DecisionMakersCard
              titles={detail.decision_makers}
              company={detail.company}
            />
            <NotesCard key={detail.company.id} company={detail.company} />
          </>
        }
      />
      <CompanyActionsBar
        companyId={detail.company.id}
        companyName={detail.company.name}
        serviceId={serviceId}
        scored={!!scoreData}
        syncedAt={detail.company.hubspot_synced_at}
        analysis={analysis}
      />
    </>
  )
}

function ScoredColumn({
  detail,
  service,
  others,
  sourcesHref,
}: {
  detail: LeadDetail
  service: LeadService
  others: ReturnType<typeof useOtherServiceScores>
  sourcesHref: string
}) {
  const scoreData = isScored(detail.score) ? detail.score : undefined
  if (!scoreData) return null
  return (
    <>
      <RuleHitsNotice hits={scoreData.rule_hits} />
      <ScoreStrip
        scoreData={scoreData}
        detail={detail}
        serviceId={service.id}
        serviceName={service.name}
        others={others}
      />
      <WhatsHappeningCard detail={detail} serviceId={service.id} />
      <SourcesSummary
        summary={detail.sources_summary}
        sourcesHref={sourcesHref}
      />
    </>
  )
}
