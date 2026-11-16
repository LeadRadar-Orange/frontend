import { useQueries } from "@tanstack/react-query"
import { useEffect, useState } from "react"

import type { AlertRuleInExtra, RulePreviewOutExtra } from "@/api/extra"
import { previewAlertRule } from "@/api/generated/alerts/alerts"
import { Skeleton } from "@/components/ui/skeleton"

import { copy } from "../copy"

const DEBOUNCE_MS = 600
const SAMPLE = 3

/** "This would have alerted you N times in the last 30 days": every rule the form saves, replayed as the user edits. */
export function RulePreview({
  bodies,
  valid,
}: {
  bodies: AlertRuleInExtra[]
  valid: boolean
}) {
  const key = JSON.stringify(bodies)
  const [debounced, setDebounced] = useState(key)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(key), DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [key])

  const debouncedBodies = JSON.parse(debounced) as AlertRuleInExtra[]
  const previews = useQueries({
    queries: debouncedBodies.map((body) => ({
      queryKey: ["alert-preview", body],
      queryFn: ({
        signal,
      }: {
        signal: AbortSignal
      }): Promise<RulePreviewOutExtra> => previewAlertRule(body, { signal }),
      enabled: valid,
      staleTime: 60_000,
      retry: false,
    })),
  })

  if (!valid) return null
  const pending = previews.some((query) => query.isPending)
  const error = previews.some((query) => query.isError)
  const count = previews.reduce(
    (sum, query) => sum + (query.data?.count ?? 0),
    0
  )
  const samples = previews
    .flatMap((query) => query.data?.notifications ?? [])
    .slice(0, SAMPLE)
  // Only a rule that brings in companies from the news answers `new_companies` (backend ТЗ B5).
  const counted = previews.filter(
    (query) => query.data?.new_companies !== undefined
  )
  const newCompanies = counted.length
    ? counted.reduce((sum, query) => sum + (query.data?.new_companies ?? 0), 0)
    : null

  return (
    <section
      aria-live="polite"
      className="flex flex-col gap-2 rounded-lg bg-muted p-4 text-[13px] leading-snug"
    >
      <span className="text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase">
        {copy.editor.previewTitle}
      </span>
      {pending ? (
        <div className="flex flex-col gap-1.5" aria-busy="true">
          <span className="text-muted-foreground">
            {copy.editor.previewLoading}
          </span>
          <Skeleton className="h-3.5 w-4/5" />
        </div>
      ) : error ? (
        <span className="text-muted-foreground">
          {copy.editor.previewError}
        </span>
      ) : (
        <>
          <span className="font-semibold">
            {copy.editor.previewCount(count, newCompanies !== null)}
          </span>
          {newCompanies !== null ? (
            <span className="font-semibold">
              {copy.editor.previewNewCompanies(newCompanies)}
            </span>
          ) : null}
          {samples.length ? (
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-text-secondary">
              {samples.map((item, index) => (
                <li key={`${item.company_id}-${index}`}>{item.title}</li>
              ))}
            </ul>
          ) : null}
        </>
      )}
    </section>
  )
}
