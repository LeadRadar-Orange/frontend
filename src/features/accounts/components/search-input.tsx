import { useEffect, useState } from "react"

import { Input } from "@/components/ui/input"
import { copy } from "@/features/accounts/copy"

const SEARCH_DEBOUNCE_MS = 300

/** Typing is local; the trimmed text reaches the URL 300 ms after the last key. Back/forward and "Clear search" flow back in. */
export function SearchInput({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const [text, setText] = useState(value)
  const [synced, setSynced] = useState(value)
  if (value !== synced) {
    setSynced(value)
    if (value !== text.trim()) setText(value)
  }

  useEffect(() => {
    const next = text.trim()
    if (next === value) return
    const timer = window.setTimeout(() => onChange(next), SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [text, value, onChange])

  return (
    <Input
      type="search"
      aria-label={copy.searchLabel}
      placeholder={copy.searchPlaceholder}
      value={text}
      onChange={(event) => setText(event.target.value)}
      className="w-[280px]"
    />
  )
}
