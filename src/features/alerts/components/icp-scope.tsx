import { useId } from "react"

import { IndustryFilter } from "@/components/filters/industry-filter"
import { MarketFilter } from "@/components/filters/market-filter"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"

import { copy } from "../copy"
import type { RuleForm } from "../lib/rule-form"

/** "" → null, anything else → a whole number ≥ 0. */
function readSize(value: string) {
  if (!value.trim()) return null
  const number = Math.round(Number(value))
  return Number.isFinite(number) ? Math.max(0, number) : null
}

/**
 * "Companies like my ideal customer": market, industry and size, and whether the news may bring in
 * companies that are not in the list yet (backend ТЗ B5).
 */
export function IcpScope({
  form,
  prefilled,
  onChange,
}: {
  form: RuleForm
  /** The filters came from the service's ideal customer profile. */
  prefilled: boolean
  onChange: (patch: Partial<RuleForm>) => void
}) {
  const minId = useId()
  const maxId = useId()
  const newsId = useId()
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-3.5">
      <div className="flex flex-wrap gap-2">
        <MarketFilter
          selected={form.countries}
          onChange={(countries) => onChange({ countries })}
        />
        <IndustryFilter
          selected={form.industries}
          onChange={(industries) => onChange({ industries })}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="font-semibold">{copy.editor.employees}</span>
        <label htmlFor={minId} className="text-muted-foreground">
          {copy.editor.employeesFrom}
        </label>
        <Input
          id={minId}
          type="number"
          min={0}
          inputMode="numeric"
          placeholder={copy.editor.employeesAny}
          value={form.employeesMin ?? ""}
          className="h-8 w-24"
          onChange={(event) =>
            onChange({ employeesMin: readSize(event.target.value) })
          }
        />
        <label htmlFor={maxId} className="text-muted-foreground">
          {copy.editor.employeesTo}
        </label>
        <Input
          id={maxId}
          type="number"
          min={0}
          inputMode="numeric"
          placeholder={copy.editor.employeesAny}
          value={form.employeesMax ?? ""}
          className="h-8 w-24"
          onChange={(event) =>
            onChange({ employeesMax: readSize(event.target.value) })
          }
        />
      </div>
      {prefilled ? (
        <p className="m-0 text-xs text-muted-foreground">
          {copy.editor.icpFromService}
        </p>
      ) : null}
      <div className="flex items-start justify-between gap-3 border-t border-subtle pt-3 text-sm">
        <label htmlFor={newsId} className="flex flex-col">
          <span className="font-semibold">{copy.editor.newCompanies}</span>
          <span className="text-xs leading-snug text-muted-foreground">
            {copy.editor.newCompaniesHint}
          </span>
        </label>
        <Switch
          id={newsId}
          checked={form.newCompanies}
          onCheckedChange={(newCompanies) => onChange({ newCompanies })}
        />
      </div>
    </div>
  )
}
