import { useQuery } from "@tanstack/react-query"
import { useEffect, useState } from "react"

const DEBOUNCE_MS = 500

/**
 * Loads a preview about 500ms after `cacheKey` changes. A null key means the
 * form is clean or invalid, so the last result is hidden.
 */
export function useLivePreview<TResult>(
  cacheKey: string | null,
  queryFn: (signal: AbortSignal) => Promise<TResult>
) {
  const [debounced, setDebounced] = useState(cacheKey)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(cacheKey), DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [cacheKey])

  const current = cacheKey !== null && debounced === cacheKey
  const query = useQuery({
    queryKey: ["impact-preview", debounced],
    queryFn: ({ signal }) => queryFn(signal),
    enabled: current,
    retry: false,
    staleTime: 30_000,
  })

  return {
    result: current ? (query.data ?? null) : null,
    pending: cacheKey !== null && (!current || query.isFetching),
    failed: current && query.isError,
  }
}
