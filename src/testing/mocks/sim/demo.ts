/**
 * `npm run dev:mock` opens on a live analysis: the companies that were never analyzed plus the one that was
 * analyzed longest ago are queued as one run right after the mock worker starts. Their Leads rows show
 * "Analyzing…" first and land with a score within about ten seconds.
 */
import type { RunOut } from "@/api/generated/model"

import { nextId, ORG_ID } from "../data/ids"
import { isoNow } from "../data/time"
import { db } from "../db"
import { enqueueCompanies } from "./worker"

const DEMO_COMPANIES = 3

export function startDemoRun(): RunOut | null {
  const tracked = db.companies.filter((c) => c.is_tracked)
  const never = tracked.filter((c) => !c.last_analyzed_at)
  const oldest = tracked
    .filter((c) => c.last_analyzed_at)
    .sort((a, b) =>
      (a.last_analyzed_at ?? "").localeCompare(b.last_analyzed_at ?? "")
    )
  const companyIds = [...never, ...oldest]
    .slice(0, DEMO_COMPANIES)
    .map((c) => c.id)
  if (!companyIds.length) return null
  const run: RunOut = {
    id: nextId(db),
    org_id: ORG_ID,
    kind: "analyze",
    status: "queued",
    params: { company_ids: companyIds, service_ids: [], mode: "incremental" },
    progress: { done: 0, total: companyIds.length, failed: 0, paused: 0 },
    error: null,
    started_at: null,
    finished_at: null,
    created_at: isoNow(),
    company_ids: companyIds,
    duration_ms: null,
  }
  db.runs.push(run)
  db.runEventSeq += 1
  db.runEvents.push({
    id: db.runEventSeq,
    run_id: run.id,
    company_id: null,
    event: "run.progress",
    data: { ...run.progress },
  })
  enqueueCompanies(run, companyIds, { mode: "incremental" })
  return run
}
