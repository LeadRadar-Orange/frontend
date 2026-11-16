import { FunnelIcon } from "@phosphor-icons/react"
import { useState, type ReactNode } from "react"

import type { CompanyOriginExtra } from "@/api/extra"
import { IndustryFilter } from "@/components/filters/industry-filter"
import { MarketFilter } from "@/components/filters/market-filter"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  copy,
  leadStatusOptions,
  originLabels,
  withinOptions,
  type LeadStatusFilter,
  type Within,
} from "@/features/accounts/copy"
import {
  hasAccountsRefinements,
  type AccountsFilters,
} from "@/features/accounts/hooks/use-accounts-params"

export type AccountsFilterActions = {
  setLead: (value: LeadStatusFilter | null) => void
  setWithin: (value: Within | null) => void
  setCountries: (codes: string[]) => void
  setIndustries: (ids: string[]) => void
  setOrigin: (value: CompanyOriginExtra | null) => void
  clearFilters: () => void
}

const ANY = "any"

function Section({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-2 border-b border-subtle px-4 py-3.5 last:border-b-0">
      <div className="flex flex-col gap-0.5">
        <h3 className="m-0 text-[13px] font-semibold">{title}</h3>
        {hint ? (
          <p className="m-0 text-xs leading-snug text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  )
}

/** "Any / option / option" as a radio list; `null` is Any. */
function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: Record<T, string>
  value: T | null
  onChange: (value: T | null) => void
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={value ?? ANY}
      onValueChange={(next) => onChange(next === ANY ? null : (next as T))}
      className="flex flex-wrap gap-x-4 gap-y-1.5"
    >
      <label className="flex items-center gap-2 text-sm">
        <RadioGroupItem value={ANY} />
        {copy.any}
      </label>
      {(Object.keys(options) as T[]).map((option) => (
        <label key={option} className="flex items-center gap-2 text-sm">
          <RadioGroupItem value={option} />
          {options[option]}
        </label>
      ))}
    </RadioGroup>
  )
}

/** Everything that narrows the company list, in one dropdown; the search box stays outside. */
export function AccountsFiltersPopover({
  filters,
  actions,
}: {
  filters: AccountsFilters
  actions: AccountsFilterActions
}) {
  const [open, setOpen] = useState(false)
  const active = hasAccountsRefinements(filters)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant={active ? "black" : "outline"}
            aria-label={copy.filtersOpen}
          />
        }
      >
        <FunnelIcon weight="bold" aria-hidden="true" />
        {copy.filters}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="max-h-[80vh] w-[460px] max-w-[calc(100vw-32px)] overflow-y-auto p-0"
      >
        <div className="flex flex-col gap-0.5 border-b border-border px-4 py-3">
          <span className="text-sm font-bold">{copy.filtersTitle}</span>
          <span className="text-xs text-muted-foreground">
            {copy.filtersSubtitle}
          </span>
        </div>
        <Section title={copy.leadStatus} hint={copy.leadStatusHint}>
          <Choice
            label={copy.leadStatus}
            options={leadStatusOptions}
            value={filters.lead}
            onChange={actions.setLead}
          />
        </Section>
        <Section title={copy.analyzedWithin}>
          <Choice
            label={copy.analyzedWithin}
            options={withinOptions}
            value={filters.within}
            onChange={actions.setWithin}
          />
        </Section>
        <Section title={`${copy.market} & ${copy.industry}`}>
          <div className="flex flex-wrap gap-2">
            <MarketFilter
              selected={filters.countries}
              onChange={actions.setCountries}
            />
            <IndustryFilter
              selected={filters.industries}
              onChange={actions.setIndustries}
            />
          </div>
        </Section>
        <Section title={copy.origin}>
          <Choice
            label={copy.origin}
            options={originLabels}
            value={filters.origin}
            onChange={actions.setOrigin}
          />
        </Section>
        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2.5">
          <Button
            variant="ghost"
            size="sm"
            disabled={!active}
            onClick={actions.clearFilters}
          >
            {copy.clearFilters}
          </Button>
          <Button size="sm" onClick={() => setOpen(false)}>
            {copy.done}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
