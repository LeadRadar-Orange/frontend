import { keepPreviousData } from "@tanstack/react-query"
import { PlayIcon } from "@phosphor-icons/react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"

import { isCompanyAnalyzing } from "@/api/extra"
import { useListCompanies } from "@/api/generated/accounts/accounts"
import { PageHeader } from "@/components/common/page-header"
import { EmptyState, ErrorState } from "@/components/common/states"
import { StickyActionBar } from "@/components/common/sticky-action-bar"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useCurrentService, withService } from "@/hooks/use-current-service"
import { useMe } from "@/hooks/use-session"
import { AccountsActiveChips } from "@/features/accounts/components/active-chips"
import {
  AccountsTable,
  AccountsTableSkeleton,
  TableCard,
  TablePagination,
} from "@/features/accounts/components/accounts-table"
import { AddCompanyDialog } from "@/features/accounts/components/add-company-dialog"
import {
  AccountsFiltersPopover,
  type AccountsFilterActions,
} from "@/features/accounts/components/filters-popover"
import { FindCompaniesSheet } from "@/features/accounts/components/find-companies-sheet"
import { CsvImportDialog } from "@/features/accounts/components/import/csv-import-dialog"
import { SearchInput } from "@/features/accounts/components/search-input"
import { copy, MAX_RUN_COMPANIES, STALE_DAYS } from "@/features/accounts/copy"
import {
  accountsListParams,
  hasAccountsRefinements,
  useAccountsParams,
} from "@/features/accounts/hooks/use-accounts-params"
import { useLeadStatusCompanies } from "@/features/accounts/hooks/use-lead-status-companies"
import { useStartAnalysis } from "@/features/accounts/hooks/use-start-analysis"
import {
  isLeadStatusSort,
  orderByLeadStatus,
  splitCompanySort,
} from "@/features/accounts/lib/sort"

const PAGE_SIZE = 50

type OpenDialog = "add" | "import" | null

/** "58 companies": a `page_size=1` read of `total`; undefined until it arrives. */
function useSubtitle() {
  const all = useListCompanies({ page_size: 1 })
  return all.data ? copy.subtitle(all.data.total) : undefined
}

export function AccountsPage() {
  const subtitle = useSubtitle()
  const {
    filters,
    findRequested,
    setQuery,
    setLead,
    setWithin,
    setCountries,
    setIndustries,
    setOrigin,
    setSort,
    setPage,
    setFind,
    clearFilters,
  } = useAccountsParams()
  const { serviceId, services } = useCurrentService()
  const { data: me } = useMe()
  const navigate = useNavigate()
  const { start, runPath, isPending: analyzing } = useStartAnalysis()
  const [selection, setSelection] = useState<ReadonlySet<string>>(
    () => new Set()
  )
  const [dialog, setDialog] = useState<OpenDialog>(null)

  const listParams = useMemo(
    () => accountsListParams(filters, serviceId, STALE_DAYS),
    [filters, serviceId]
  )
  const list = useListCompanies(
    { ...listParams, page: filters.page, page_size: PAGE_SIZE },
    {
      query: {
        placeholderData: keepPreviousData,
        // A company being analyzed shows a spinner: keep the page fresh while any is.
        refetchInterval: (query) =>
          query.state.data?.items.some(isCompanyAnalyzing) ? 5_000 : false,
      },
    }
  )
  const leadDirection = isLeadStatusSort(filters.sort)
    ? splitCompanySort(filters.sort).direction
    : null
  const ranked = useLeadStatusCompanies(listParams, leadDirection !== null)
  const companies = useMemo(() => {
    const pageItems = list.data?.items ?? []
    if (!leadDirection) return pageItems
    if (ranked.data) {
      const start = (filters.page - 1) * PAGE_SIZE
      return orderByLeadStatus(ranked.data, leadDirection).slice(
        start,
        start + PAGE_SIZE
      )
    }
    return orderByLeadStatus(pageItems, leadDirection)
  }, [list.data?.items, leadDirection, ranked.data, filters.page])

  // Past the last page (after deletes, or a bookmarked page of a shorter list): go to the last one.
  const total = list.data?.total ?? 0
  const pastEnd =
    !list.isPlaceholderData && list.data?.items.length === 0 && filters.page > 1
  useEffect(() => {
    if (pastEnd) setPage(Math.max(1, Math.ceil(total / PAGE_SIZE)))
  }, [pastEnd, total, setPage])

  const hrefOf = useCallback(
    (companyId: string) => withService(`/companies/${companyId}`, serviceId),
    [serviceId]
  )

  const changeSelection = useCallback((ids: string[], selected: boolean) => {
    setSelection((current) => {
      const next = new Set(current)
      for (const id of ids) {
        if (selected) next.add(id)
        else next.delete(id)
      }
      return next
    })
  }, [])

  const pageIds = companies.map((company) => company.id)
  const allOnPage =
    pageIds.length > 0 && pageIds.every((id) => selection.has(id))

  const analyzeSelected = async () => {
    const ids = [...selection]
    const run = await start(ids)
    if (!run) return
    toast.success(copy.analysisStarted(ids.length))
    setSelection(new Set())
    void navigate(runPath(run.id))
  }
  const openRun = (runId: string) => {
    setFind(false)
    void navigate(runPath(runId))
  }

  const actions: AccountsFilterActions = {
    setLead,
    setWithin,
    setCountries,
    setIndustries,
    setOrigin,
    clearFilters,
  }
  const filtered = !!filters.q || hasAccountsRefinements(filters)

  let content
  if (list.isPending) {
    content = (
      <AccountsTableSkeleton sort={filters.sort} onSortChange={setSort} />
    )
  } else if (list.isError) {
    content = (
      <ErrorState
        title={copy.loadError}
        error={list.error}
        onRetry={() => void list.refetch()}
      />
    )
  } else if (list.data.total === 0 && !filtered) {
    content = (
      <EmptyState
        title={copy.empty.title}
        actions={
          <>
            <Button variant="outline" onClick={() => setDialog("import")}>
              {copy.importCsv}
            </Button>
            <Button onClick={() => setFind(true)}>{copy.discover}</Button>
          </>
        }
      >
        {copy.empty.body}
      </EmptyState>
    )
  } else if (list.data.total === 0) {
    content = (
      <EmptyState
        title={
          filters.q ? copy.empty.noMatch(filters.q) : copy.empty.noFilterMatch
        }
        actions={
          <Button
            variant="link"
            onClick={() => (filters.q ? setQuery("") : clearFilters())}
          >
            {filters.q ? copy.empty.clearSearch : copy.empty.clearFilter}
          </Button>
        }
      />
    )
  } else {
    content = (
      <>
        <AccountsTable
          companies={companies}
          selection={selection}
          onSelectionChange={changeSelection}
          hrefOf={hrefOf}
          admin={me?.role === "admin"}
          fetching={
            list.isPlaceholderData ||
            (leadDirection !== null && ranked.isFetching && !ranked.data)
          }
          sort={filters.sort}
          onSortChange={setSort}
        />
        <TablePagination
          page={filters.page}
          pageSize={PAGE_SIZE}
          total={list.data.total}
          onPageChange={setPage}
        />
      </>
    )
  }

  const overLimit = selection.size > MAX_RUN_COMPANIES
  const analyzeButton = (
    <Button
      variant="black"
      disabled={selection.size === 0 || overLimit || analyzing}
      onClick={() => void analyzeSelected()}
    >
      <PlayIcon weight="bold" aria-hidden="true" />
      {copy.analyzeSelected(selection.size)}
    </Button>
  )

  return (
    <>
      <PageHeader
        title={copy.title}
        subtitle={subtitle}
        className="sticky top-0 z-10"
        actions={
          <>
            <Button variant="outline" onClick={() => setDialog("add")}>
              {copy.addCompany}
            </Button>
            <Button variant="outline" onClick={() => setDialog("import")}>
              {copy.importCsv}
            </Button>
            <Button onClick={() => setFind(true)}>{copy.discover}</Button>
          </>
        }
      />
      <div className="flex flex-col gap-3.5 px-8 py-5">
        <p className="m-0 text-[13px] text-muted-foreground">{copy.intro}</p>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={filters.q} onChange={setQuery} />
          <AccountsFiltersPopover filters={filters} actions={actions} />
        </div>
        <AccountsActiveChips filters={filters} actions={actions} />
        <TableCard>{content}</TableCard>
      </div>

      <StickyActionBar
        note={selection.size ? copy.analyzeNote : copy.analyzeNoteEmpty}
      >
        {pageIds.length ? (
          <Button
            variant="outline"
            onClick={() => changeSelection(pageIds, !allOnPage)}
          >
            {allOnPage ? copy.clearSelection : copy.selectAllOnPage}
          </Button>
        ) : null}
        {selection.size ? (
          <span className="text-[13px] text-muted-foreground">
            {copy.selected(selection.size)}
          </span>
        ) : null}
        {overLimit ? (
          <Tooltip>
            <TooltipTrigger
              render={<span tabIndex={0} className="inline-flex rounded-md" />}
            >
              {analyzeButton}
            </TooltipTrigger>
            <TooltipContent>{copy.runLimit}</TooltipContent>
          </Tooltip>
        ) : (
          analyzeButton
        )}
      </StickyActionBar>

      <AddCompanyDialog
        open={dialog === "add"}
        onOpenChange={(open) => setDialog(open ? "add" : null)}
      />
      <CsvImportDialog
        open={dialog === "import"}
        onOpenChange={(open) => setDialog(open ? "import" : null)}
      />
      <FindCompaniesSheet
        open={findRequested}
        onOpenChange={setFind}
        serviceId={serviceId}
        services={services}
        onStarted={openRun}
      />
    </>
  )
}
