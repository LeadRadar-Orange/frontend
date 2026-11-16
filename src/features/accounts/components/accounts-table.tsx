import {
  CaretDownIcon,
  CaretUpDownIcon,
  CaretUpIcon,
} from "@phosphor-icons/react"
import type { ReactNode } from "react"
import { cn } from "cn"

import type { CompanyRow } from "@/api/extra"
import { InfoTip } from "@/components/common/info-tip"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { AccountRow } from "@/features/accounts/components/account-row"
import { accountsGrid } from "@/features/accounts/components/accounts-grid"
import { PageCheckbox } from "@/features/accounts/components/page-checkbox"
import { copy } from "@/features/accounts/copy"
import { useIndustryNames } from "@/features/accounts/hooks/use-meta-names"
import {
  nextCompanySort,
  splitCompanySort,
  type CompanySort,
  type CompanySortField,
} from "@/features/accounts/lib/sort"

const SKELETON_ROWS = 12

export function TableCard({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      {children}
    </div>
  )
}

function SortHeader({
  field,
  label,
  sort,
  onSortChange,
  trailing,
}: {
  field: CompanySortField
  label: string
  sort: CompanySort | null
  onSortChange: (sort: CompanySort | null) => void
  trailing?: ReactNode
}) {
  const active =
    sort && splitCompanySort(sort).field === field
      ? splitCompanySort(sort).direction
      : null
  return (
    <span
      role="columnheader"
      aria-sort={
        active === "asc"
          ? "ascending"
          : active === "desc"
            ? "descending"
            : "none"
      }
      className={trailing ? "flex items-center gap-1.5" : undefined}
    >
      <button
        type="button"
        onClick={() => onSortChange(nextCompanySort(sort, field))}
        className={cn(
          "inline-flex items-center gap-1 rounded-[2px] text-left whitespace-nowrap hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black",
          active && "text-black"
        )}
      >
        {label}
        {active === "asc" ? (
          <CaretUpIcon aria-hidden className="size-3 shrink-0" />
        ) : active === "desc" ? (
          <CaretDownIcon aria-hidden className="size-3 shrink-0" />
        ) : (
          <CaretUpDownIcon aria-hidden className="size-3 shrink-0 opacity-40" />
        )}
      </button>
      {trailing}
    </span>
  )
}

function HeaderRow({
  selectAll,
  sort,
  onSortChange,
}: {
  selectAll?: ReactNode
  sort: CompanySort | null
  onSortChange: (sort: CompanySort | null) => void
}) {
  return (
    <div role="rowgroup">
      <div
        role="row"
        className={cn(
          accountsGrid,
          "h-10 border-b border-border bg-muted text-xs font-semibold text-muted-foreground"
        )}
      >
        <span role="columnheader" className="flex">
          {selectAll}
        </span>
        <SortHeader
          field="name"
          label={copy.columns.company}
          sort={sort}
          onSortChange={onSortChange}
        />
        <SortHeader
          field="priority"
          label={copy.columns.leadStatus}
          sort={sort}
          onSortChange={onSortChange}
          trailing={
            <InfoTip label={copy.columns.leadStatus}>
              {copy.leadStatusHelp}
            </InfoTip>
          }
        />
        <span role="columnheader">{copy.columns.country}</span>
        <span role="columnheader">{copy.columns.industry}</span>
        <SortHeader
          field="employees"
          label={copy.columns.employees}
          sort={sort}
          onSortChange={onSortChange}
        />
        <span role="columnheader">{copy.columns.origin}</span>
        <span role="columnheader" className="flex items-center gap-1.5">
          {copy.columns.sources}
          <InfoTip label={copy.columns.sources}>{copy.sourcesHelp}</InfoTip>
        </span>
        <SortHeader
          field="last_analyzed_at"
          label={copy.columns.lastAnalysed}
          sort={sort}
          onSortChange={onSortChange}
        />
        <span role="columnheader" className="sr-only">
          {copy.columns.watch} · {copy.columns.actions}
        </span>
      </div>
    </div>
  )
}

export function AccountsTableSkeleton({
  sort,
  onSortChange,
}: {
  sort: CompanySort | null
  onSortChange: (sort: CompanySort | null) => void
}) {
  return (
    <div
      role="table"
      aria-label={copy.title}
      aria-busy
      className="overflow-x-auto"
    >
      <HeaderRow sort={sort} onSortChange={onSortChange} />
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <div
          key={index}
          aria-hidden
          className={cn(accountsGrid, "h-[52px] border-b border-subtle")}
        >
          <Skeleton className="size-4" />
          <span className="flex flex-col gap-1.5 pr-3">
            <Skeleton className="h-3.5 w-40 max-w-full" />
            <Skeleton className="h-3 w-24 max-w-full" />
          </span>
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-3.5 w-6" />
          <Skeleton className="mr-3 h-3.5 w-20" />
          <Skeleton className="h-3.5 w-12" />
          <Skeleton className="h-5 w-14" />
          <Skeleton className="h-1.5 w-[60px]" />
          <Skeleton className="h-3.5 w-14" />
          <span />
        </div>
      ))}
    </div>
  )
}

export function AccountsTable({
  companies,
  selection,
  onSelectionChange,
  hrefOf,
  admin,
  fetching,
  sort,
  onSortChange,
}: {
  companies: CompanyRow[]
  selection: ReadonlySet<string>
  onSelectionChange: (ids: string[], selected: boolean) => void
  hrefOf: (companyId: string) => string
  /** Admins can delete companies and pause their re-checks. */
  admin: boolean
  fetching: boolean
  sort: CompanySort | null
  onSortChange: (sort: CompanySort | null) => void
}) {
  const industryNames = useIndustryNames()
  const selectedOnPage = companies.filter((company) =>
    selection.has(company.id)
  ).length
  const allSelected =
    companies.length > 0 && selectedOnPage === companies.length

  return (
    <div
      role="table"
      aria-label={copy.title}
      className={cn(
        "overflow-x-auto transition-opacity",
        fetching && "opacity-60"
      )}
    >
      <HeaderRow
        sort={sort}
        onSortChange={onSortChange}
        selectAll={
          <PageCheckbox
            label={copy.columns.select}
            checked={allSelected}
            indeterminate={selectedOnPage > 0 && !allSelected}
            onCheckedChange={() =>
              onSelectionChange(
                companies.map((company) => company.id),
                !allSelected
              )
            }
          />
        }
      />
      <div role="rowgroup">
        {companies.map((company) => (
          <AccountRow
            key={company.id}
            company={company}
            industryNames={industryNames}
            href={hrefOf(company.id)}
            selected={selection.has(company.id)}
            onSelectedChange={(id, selected) =>
              onSelectionChange([id], selected)
            }
            admin={admin}
            onDeleted={(id) => onSelectionChange([id], false)}
          />
        ))}
      </div>
    </div>
  )
}

export function TablePagination({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}) {
  const from = Math.min((page - 1) * pageSize + 1, total)
  const to = Math.min(page * pageSize, total)
  return (
    <nav
      aria-label={copy.pagination}
      className="flex h-12 items-center gap-2 px-4 text-[13px] text-muted-foreground"
    >
      <span>{copy.range(from, to, total)}</span>
      <div className="ml-auto flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          {copy.previous}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={to >= total}
          onClick={() => onPageChange(page + 1)}
        >
          {copy.next}
        </Button>
      </div>
    </nav>
  )
}
