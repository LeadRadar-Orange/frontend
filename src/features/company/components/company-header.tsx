import type { ReactNode } from "react"

import { useGetCountries, useGetIndustries } from "@/api/generated/meta/meta"
import type { CompanyOut, LeadDetail } from "@/api/generated/model"
import { CompanyLogo } from "@/components/common/company-logo"
import { WatchButton } from "@/components/common/watch-button"
import { Skeleton } from "@/components/ui/skeleton"
import { humanize } from "@/lib/labels"

import { employeesText, relativeShort } from "../lib/text"
import { CompanyCrumbs } from "./company-crumbs"
import { ExternalLink } from "./external-link"

function HeaderFrame({ children }: { children: ReactNode }) {
  return (
    <header className="flex shrink-0 flex-col gap-4 border-b border-border bg-card px-8 pt-5 pr-28 pb-5">
      {children}
    </header>
  )
}

/** Three facts at most: country · industry · employees. */
function useFacts(company: CompanyOut) {
  const countries = useGetCountries({ query: { staleTime: Infinity } })
  const industries = useGetIndustries({ query: { staleTime: Infinity } })
  const country = company.country_code
    ? (countries.data?.find((item) => item.code === company.country_code)
        ?.name ?? company.country_code)
    : null
  const industry = company.industry_ids[0]
    ? (industries.data?.find((item) => item.id === company.industry_ids[0])
        ?.label ?? humanize(company.industry_ids[0]))
    : null
  const employees =
    company.employees != null ? employeesText(company.employees) : null
  return [country, industry, employees].filter(Boolean) as string[]
}

/** When we last read the company's news and jobs. Watch is the only switch a salesperson sees (ТЗ B1). */
function LastChecked({ company }: { company: CompanyOut }) {
  return (
    <span className="text-[13px] text-muted-foreground">
      {company.last_analyzed_at
        ? `Checked ${relativeShort(company.last_analyzed_at)}`
        : "Not checked yet"}
    </span>
  )
}

/** Name, domain, three facts, when we last checked, and the Watch bell. The actions live in the bottom bar. */
export function CompanyHeader({
  detail,
  serviceId,
}: {
  detail: LeadDetail
  serviceId: string | undefined
}) {
  const { company } = detail
  const facts = useFacts(company)
  return (
    <HeaderFrame>
      <CompanyCrumbs serviceId={serviceId} trail={[{ label: company.name }]} />
      <div className="flex items-start gap-4">
        <CompanyLogo
          name={company.name}
          domain={company.domain}
          logoUrl={company.logo_url}
          size="lg"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="m-0 text-[28px] leading-[normal] font-bold tracking-[-0.01em]">
              {company.name}
            </h1>
            <ExternalLink
              href={company.homepage_url ?? `https://${company.domain}`}
              className="text-sm text-muted-foreground hover:text-link-hover"
            >
              {company.domain} ↗
            </ExternalLink>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-text-secondary">
            {facts.length ? <span>{facts.join(" · ")}</span> : null}
            <LastChecked company={company} />
          </div>
        </div>
        <WatchButton
          companyId={company.id}
          companyName={company.name}
          watched={detail.watched}
          className="shrink-0"
        />
      </div>
    </HeaderFrame>
  )
}

export function CompanyHeaderSkeleton() {
  return (
    <HeaderFrame>
      <CompanyCrumbs serviceId={undefined} trail={[null]} />
      <div className="flex items-start gap-4">
        <Skeleton className="size-14 rounded-lg" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-7 w-60" />
          <Skeleton className="h-[22px] w-96" />
        </div>
        <Skeleton className="h-9 w-24" />
      </div>
    </HeaderFrame>
  )
}

/** The breadcrumb-only header shown above not-found and error states. */
export function CompanyHeaderFallback() {
  return (
    <HeaderFrame>
      <CompanyCrumbs serviceId={undefined} trail={[{ label: "Company" }]} />
    </HeaderFrame>
  )
}
