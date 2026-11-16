import { ArrowRightIcon } from "@phosphor-icons/react"
import { useId, useState, type FormEvent, type ReactNode } from "react"
import { useNavigate } from "react-router"
import { cn } from "cn"

import type { Tier } from "@/api/generated/model"
import { IndustryFilter } from "@/components/filters/industry-filter"
import { MarketFilter } from "@/components/filters/market-filter"
import {
  TemperaturePicker,
  TrendPicker,
} from "@/components/search/trend-picker"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useCurrentService } from "@/hooks/use-current-service"
import { useMe } from "@/hooks/use-session"
import {
  emptySearch,
  leadsHref,
  rememberSearch,
  type LeadSearch,
} from "@/lib/lead-search"
import { tierChipLabels } from "@/lib/labels"
import { writeStorage, storageKeys } from "@/lib/storage"

function Step({
  number,
  title,
  hint,
  children,
}: {
  number: number
  title: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="flex gap-3">
      <span
        aria-hidden="true"
        className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background"
      >
        {number}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-col">
          <span className="text-sm font-semibold">{title}</span>
          {hint ? (
            <span className="text-[13px] text-muted-foreground">{hint}</span>
          ) : null}
        </div>
        {children}
      </div>
    </div>
  )
}

const ANY_TIER = "any"
const tierChoices: { value: Tier | typeof ANY_TIER; label: string }[] = [
  { value: ANY_TIER, label: "Any" },
  { value: "hot", label: tierChipLabels.hot },
  { value: "warm", label: tierChipLabels.warm },
  { value: "cold", label: tierChipLabels.cold },
]

/**
 * The start of every lead search: what you sell, what should be happening at the company and where.
 * Submitting opens the Leads list with these criteria in the URL (and remembers the search).
 */
export function LeadSearchForm({
  initial,
  variant = "full",
  submitLabel = "Search leads",
  className,
}: {
  initial?: Partial<LeadSearch>
  /** "compact": the Home hero (no status, name or toggles). */
  variant?: "compact" | "full"
  submitLabel?: string
  className?: string
}) {
  const navigate = useNavigate()
  const { data: me } = useMe()
  const { serviceId: currentServiceId, services } = useCurrentService()
  const [search, setSearch] = useState<LeadSearch>({
    ...emptySearch,
    ...initial,
  })
  const serviceId = search.serviceId ?? currentServiceId
  const nameId = useId()
  const update = (patch: Partial<LeadSearch>) =>
    setSearch((current) => ({ ...current, ...patch }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const final = { ...search, serviceId }
    if (serviceId) writeStorage(storageKeys.service, serviceId)
    if (me) rememberSearch(me.id, final)
    void navigate(leadsHref(final))
  }

  const full = variant === "full"
  let step = 0

  return (
    <form onSubmit={submit} className={cn("flex flex-col gap-5", className)}>
      {services.length > 1 ? (
        <Step
          number={++step}
          title="What are you selling?"
          hint="Leads are ranked for one service at a time."
        >
          <Select
            items={services.map((service) => ({
              value: service.id,
              label: service.name,
            }))}
            value={serviceId ?? null}
            onValueChange={(value) => {
              if (typeof value === "string") update({ serviceId: value })
            }}
          >
            <SelectTrigger aria-label="Service" className="min-w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {services.map((service) => (
                <SelectItem key={service.id} value={service.id}>
                  {service.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Step>
      ) : null}

      <Step
        number={++step}
        title="What should be happening at the company?"
        hint="Pick one or more. Leave empty to see every lead."
      >
        <TrendPicker
          value={search.trends}
          onChange={(trends) => update({ trends })}
        />
        {search.trends.length ? (
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
            How strong should the signal be?
            <TemperaturePicker
              value={search.temperature}
              onChange={(temperature) => update({ temperature })}
            />
          </div>
        ) : null}
      </Step>

      <Step
        number={++step}
        title="Where and in which industry?"
        hint="Leave empty for all markets and industries."
      >
        <div className="flex flex-wrap gap-2">
          <MarketFilter
            selected={search.countries}
            onChange={(countries) => update({ countries })}
          />
          <IndustryFilter
            selected={search.industries}
            onChange={(industries) => update({ industries })}
          />
        </div>
      </Step>

      {full ? (
        <Step number={++step} title="Anything else?">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
              Lead status
              <ToggleGroup
                aria-label="Lead status"
                value={[search.tier ?? ANY_TIER]}
                onValueChange={(next) => {
                  const picked = next[0]
                  if (!picked) return
                  update({
                    tier: picked === ANY_TIER ? null : (picked as Tier),
                  })
                }}
              >
                {tierChoices.map((choice) => (
                  <ToggleGroupItem key={choice.value} value={choice.value}>
                    {choice.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <label className="flex items-center gap-2">
                <Checkbox
                  checked={search.onlyNew}
                  onCheckedChange={(onlyNew) => update({ onlyNew })}
                />
                Only new signals from the last 7 days
              </label>
              <label className="flex items-center gap-2">
                <Checkbox
                  checked={search.watched}
                  onCheckedChange={(watched) => update({ watched })}
                />
                Only companies I watch
              </label>
            </div>
            <div className="flex max-w-md flex-col gap-1.5">
              <label
                htmlFor={nameId}
                className="text-[13px] text-muted-foreground"
              >
                Company name or website (optional)
              </label>
              <Input
                id={nameId}
                value={search.q}
                placeholder="e.g. DHL or dhl.com"
                onChange={(event) => update({ q: event.target.value })}
              />
            </div>
          </div>
        </Step>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 pl-9">
        <Button type="submit" size="lg">
          {submitLabel}
          <ArrowRightIcon weight="bold" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => setSearch({ ...emptySearch, serviceId })}
        >
          Clear
        </Button>
      </div>
    </form>
  )
}
