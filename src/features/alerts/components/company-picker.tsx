import { XIcon } from "@phosphor-icons/react"
import { useDeferredValue, useId, useState } from "react"

import {
  useGetCompany,
  useListCompanies,
} from "@/api/generated/accounts/accounts"
import { Input } from "@/components/ui/input"

import { copy } from "../copy"

function CompanyChip({ id, onRemove }: { id: string; onRemove: () => void }) {
  const company = useGetCompany(id, { query: { staleTime: 5 * 60_000 } })
  const name = company.data?.name ?? "…"
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted py-0.5 pr-1 pl-2.5 text-[13px]">
      {name}
      <button
        type="button"
        aria-label={`Remove ${name}`}
        onClick={onRemove}
        className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-subtle hover:text-foreground"
      >
        <XIcon size={12} weight="bold" aria-hidden="true" />
      </button>
    </span>
  )
}

/** "Pick companies": search by name, click to add, chips to remove. */
export function CompanyPicker({
  selected,
  onChange,
}: {
  selected: string[]
  onChange: (ids: string[]) => void
}) {
  const inputId = useId()
  const [query, setQuery] = useState("")
  const q = useDeferredValue(query.trim())
  const results = useListCompanies(
    { q, page_size: 6 },
    { query: { enabled: q.length >= 2, staleTime: 30_000 } }
  )
  const options = (results.data?.items ?? []).filter(
    (c) => !selected.includes(c.id)
  )

  return (
    <div className="flex flex-col gap-2">
      {selected.length ? (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((id) => (
            <CompanyChip
              key={id}
              id={id}
              onRemove={() => onChange(selected.filter((item) => item !== id))}
            />
          ))}
        </div>
      ) : null}
      <label htmlFor={inputId} className="sr-only">
        {copy.editor.companySearch}
      </label>
      <Input
        id={inputId}
        value={query}
        placeholder={copy.editor.companySearch}
        onChange={(event) => setQuery(event.target.value)}
      />
      {q.length >= 2 ? (
        options.length ? (
          <ul className="m-0 flex list-none flex-col rounded-md border border-border p-1">
            {options.map((company) => (
              <li key={company.id}>
                <button
                  type="button"
                  onClick={() => {
                    onChange([...selected, company.id])
                    setQuery("")
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-muted"
                >
                  <span className="truncate font-medium">{company.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {company.domain}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : results.isFetching ? null : (
          <p className="m-0 text-[13px] text-muted-foreground">
            {copy.editor.companyNone}
          </p>
        )
      ) : null}
    </div>
  )
}
