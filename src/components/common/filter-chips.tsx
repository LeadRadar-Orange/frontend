import { XIcon } from "@phosphor-icons/react"

export type FilterChip = { key: string; label: string; remove: () => void }

/** Active filters as removable chips under a filter row, with one "Clear" link; nothing when none is active. */
export function FilterChips({
  chips,
  onClear,
  clearLabel = "Clear filters",
}: {
  chips: FilterChip[]
  onClear: () => void
  clearLabel?: string
}) {
  if (!chips.length) return null
  return (
    <ul
      aria-label="Active filters"
      className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0"
    >
      {chips.map((chip) => (
        <li key={chip.key}>
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card py-0.5 pr-1 pl-2.5 text-[13px]">
            {chip.label}
            <button
              type="button"
              aria-label={`Remove filter ${chip.label}`}
              onClick={chip.remove}
              className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-subtle hover:text-foreground"
            >
              <XIcon size={12} weight="bold" aria-hidden="true" />
            </button>
          </span>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={onClear}
          className="px-1.5 text-[13px] text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          {clearLabel}
        </button>
      </li>
    </ul>
  )
}
