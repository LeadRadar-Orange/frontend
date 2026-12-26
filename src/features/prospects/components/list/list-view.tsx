import { BellRingingIcon, PlayIcon } from "@phosphor-icons/react"
import { Link } from "react-router"

import { EmptyState, ErrorState } from "@/components/common/states"
import { StickyActionBar } from "@/components/common/sticky-action-bar"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { withService } from "@/hooks/use-current-service"
import { useIndustryLabel } from "@/hooks/use-industry-label"
import { searchParams } from "@/lib/lead-search"
import { prospectsCopy } from "@/features/prospects/copy"
import { ViewSwitch } from "@/features/prospects/components/view-switch"
import { ActiveChips } from "@/features/prospects/components/list/active-chips"
import {
  FiltersPopover,
  type FilterActions,
} from "@/features/prospects/components/list/filters-popover"
import { LeadRow } from "@/features/prospects/components/list/lead-row"
import {
  LeadsFooter,
  LeadsTable,
} from "@/features/prospects/components/list/leads-table"
import { ProspectsHeader } from "@/features/prospects/components/list/prospects-header"
import { SearchBox } from "@/features/prospects/components/list/search-box"
import { SearchSummary } from "@/features/prospects/components/list/search-summary"
import { StatusCards } from "@/features/prospects/components/list/status-cards"
import { useRankedLeads } from "@/features/prospects/hooks/use-ranked-leads"
import { useProspectsParams } from "@/features/prospects/hooks/use-prospects-params"
import { useReanalyzeAll } from "@/features/prospects/hooks/use-reanalyze-all"
import { useTierCounts } from "@/features/prospects/hooks/use-tier-counts"
import { hasRefinements } from "@/features/prospects/lib/params"

/** The ranked list: who to contact today and why. */
export function ListView({
  serviceId,
  serviceName,
}: {
  serviceId: string
  serviceName: string
}) {
  const url = useProspectsParams()
  const { filters, setPage } = url
  const industryLabel = useIndustryLabel()
  const counts = useTierCounts(serviceId)
  const { leads, filterParams, pageCount, firstRank, rows, empty } =
    useRankedLeads(serviceId, filters, setPage)
  const reanalyze = useReanalyzeAll(serviceId, url.setRun)
  const data = leads.data
  const filtered = filters.tier !== null || hasRefinements(filters)
  const actions: FilterActions = {
    ...url,
    setDisqualified: (only) => url.setTier(only ? "disqualified" : null),
    clearFilters: () =>
      url.clearFilters({ includeTier: filters.tier === "disqualified" }),
  }
  // "Get auto signals for this search" opens the auto-signal editor pre-filled from these filters.
  const alertParams = searchParams({ ...filters, serviceId })
  alertParams.set("create", "1")
  const alertHref = `/auto-signals?${alertParams.toString()}`

  let state = null
  if (leads.isError) {
    state = (
      <ErrorState
        title={prospectsCopy.loadError}
        error={leads.error}
        onRetry={() => void leads.refetch()}
      />
    )
  } else if (empty && (!filtered || counts.all.total === 0)) {
    state = (
      <EmptyState
        title={prospectsCopy.noLeadsTitle}
        actions={
          <Link
            to={withService("/companies", serviceId)}
            className={buttonVariants()}
          >
            {prospectsCopy.addAccounts}
          </Link>
        }
      >
        {prospectsCopy.noLeadsBody}
      </EmptyState>
    )
  } else if (empty) {
    state = (
      <EmptyState
        title={prospectsCopy.noMatches}
        actions={
          <Button
            variant="ghost"
            onClick={() => url.clearFilters({ includeTier: true })}
          >
            {prospectsCopy.clearFilters}
          </Button>
        }
      />
    )
  }

  const changePage = (page: number) => {
    setPage(page)
    window.scrollTo({ top: 0 })
  }

  return (
    <>
      <ProspectsHeader
        serviceName={serviceName}
        exportParams={filterParams}
        canExport={!!data && data.total > 0}
      />
      <div className="flex flex-col gap-4 px-8 pt-5">
        <StatusCards
          tier={filters.tier}
          counts={counts}
          onChange={url.setTier}
        />
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox value={filters.q} onCommit={url.setQuery} />
          <FiltersPopover
            filters={filters}
            actions={actions}
            initiallyOpen={url.filtersRequested}
            onOpened={url.clearFiltersFlag}
          />
          <Tooltip>
            <TooltipTrigger
              render={
                <Link
                  to={alertHref}
                  className={buttonVariants({ variant: "outline" })}
                />
              }
            >
              <BellRingingIcon weight="bold" aria-hidden="true" />
              {prospectsCopy.autoSignal}
            </TooltipTrigger>
            <TooltipContent>{prospectsCopy.autoSignalTip}</TooltipContent>
          </Tooltip>
          <ViewSwitch current="list" className="ml-auto" />
        </div>
        <ActiveChips filters={filters} actions={actions} />
        <SearchSummary
          search={filters}
          serviceName={serviceName}
          shown={data?.items.length}
          total={data?.total}
        />
      </div>
      <LeadsTable
        sort={filters.sort}
        onSortChange={url.setSort}
        loading={!data}
        refreshing={leads.isPlaceholderData}
        state={state}
        rows={rows.map((lead, index) => (
          <LeadRow
            key={lead.company.id}
            lead={lead}
            rank={firstRank + index}
            serviceId={serviceId}
            industryLabel={industryLabel}
          />
        ))}
        footer={
          data ? (
            <LeadsFooter
              shown={data.items.length}
              total={data.total}
              page={filters.page}
              pageCount={pageCount}
              disabled={leads.isPlaceholderData}
              onPageChange={changePage}
            />
          ) : null
        }
      />
      <StickyActionBar note={prospectsCopy.reanalyzeAllNote}>
        <Button
          variant="black"
          disabled={reanalyze.isPending || !data || data.total === 0}
          onClick={() => reanalyze.mutate()}
        >
          <PlayIcon weight="bold" aria-hidden="true" />
          {reanalyze.isPending
            ? prospectsCopy.reanalyzing
            : prospectsCopy.reanalyzeAll}
        </Button>
      </StickyActionBar>
    </>
  )
}
