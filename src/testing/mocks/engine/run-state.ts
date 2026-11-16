/**
 * A company's place in an analysis run: queued, running, done, failed or paused (backend: the run's
 * company rows). Derived from the worker runtime (queued/active slots) and the stored `company.done` events.
 */
import type { RunOut } from "@/api/generated/model"

import type { DbState } from "../types"

export type AnalysisStatus = "queued" | "running" | "done" | "failed" | "paused"

const ACTIVE = new Set(["queued", "running", "pending"])

export const isActiveRun = (run: RunOut) => ACTIVE.has(run.status)

/** The newest run (by creation) that includes the company, optionally only among the given runs. */
export function latestRunFor(
  state: DbState,
  companyId: string,
  within?: Set<string>
): RunOut | undefined {
  return [...state.runs]
    .filter(
      (run) =>
        run.params.company_ids.includes(companyId) &&
        (!within || within.has(run.id))
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
}

export function companyRunStatus(
  state: DbState,
  run: RunOut,
  companyId: string
): AnalysisStatus {
  const runtime = state.runtime[run.id]
  if (runtime) {
    if (runtime.active.includes(companyId)) return "running"
    if (runtime.pending.includes(companyId)) return "queued"
  }
  let outcome: AnalysisStatus | null = null
  for (const event of state.runEvents) {
    if (event.run_id !== run.id || event.event !== "company.done") continue
    if (event.data.company_id !== companyId) continue
    const status = String(event.data.status)
    // A cancelled company reads as failed (backend: the run's company outcome).
    outcome =
      status === "failed" || status === "cancelled"
        ? "failed"
        : status === "paused"
          ? "paused"
          : "done"
  }
  if (outcome) return outcome
  if (isActiveRun(run)) return "queued"
  return run.status === "failed" ? "failed" : "done"
}

/** True while the run is active and the company has not finished in it. */
export function isAnalyzing(state: DbState, run: RunOut, companyId: string) {
  const status = companyRunStatus(state, run, companyId)
  return status === "queued" || status === "running"
}

/** Wall-clock duration of a finished run, or so far for an active one; null before it started. */
export function runDurationMs(run: RunOut, now = Date.now()): number | null {
  const start = run.started_at ?? run.created_at
  if (!run.started_at && !run.finished_at) return null
  const end = run.finished_at ? new Date(run.finished_at).getTime() : now
  return Math.max(0, end - new Date(start).getTime())
}

/** Backend LeadListItem.analysis_stage: the stage of the company's latest company.stage event in a running run. */
export function companyRunStage(
  state: DbState,
  runId: string | null,
  companyId: string
): string | null {
  if (!runId) return null
  let stage: string | null = null
  for (const event of state.runEvents) {
    if (event.run_id !== runId || event.data.company_id !== companyId) continue
    if (event.event === "company.stage") stage = String(event.data.stage)
    else if (event.event === "company.done") stage = null
  }
  return stage
}
