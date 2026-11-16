import { useListRuns } from "@/api/generated/runs/runs"
import { isRunActive } from "@/hooks/use-run-events"

/**
 * Ids of the newest analyses, newest first, for "From analysis: last N". Shares the sidebar's runs query
 * (same params), which already refreshes every 5 s while a run is active.
 */
export function useLastRunIds(enabled: boolean) {
  const runs = useListRuns(
    { limit: 10 },
    {
      query: {
        enabled,
        refetchInterval: (query) =>
          query.state.data?.some((run) => isRunActive(run.status))
            ? 5_000
            : 60_000,
      },
    }
  )
  return {
    ids: (runs.data ?? [])
      .filter((run) => run.kind === "analyze" || run.kind === "refresh")
      .map((run) => run.id),
    isPending: enabled && runs.isPending,
  }
}
