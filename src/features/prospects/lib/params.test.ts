import { describe, expect, it } from "vitest"

import {
  analyzingFirst,
  leadFilterParams,
  POLL_MS,
  pollInterval,
  readFilters,
} from "@/features/prospects/lib/params"

const SERVICE = "33333333-3333-4333-8333-333333333333"
const read = (query: string) => readFilters(new URLSearchParams(query))

describe("Leads filters → GET /leads params", () => {
  it("sends only the service and sort when nothing is set", () => {
    expect(leadFilterParams(SERVICE, read(""))).toEqual({
      service_id: SERVICE,
      sort: "priority:desc",
    })
  })

  it("maps every dropdown control to its query parameter", () => {
    const filters = read(
      "tier=hot&country=DE,AT&industry=logistics&trend=hiring,layoffs&temp=strong&new=1&watched=1&min=40&q=dhl"
    )
    expect(leadFilterParams(SERVICE, filters)).toEqual({
      service_id: SERVICE,
      tier: ["hot"],
      country: ["DE", "AT"],
      industry: ["logistics"],
      trend: ["hiring", "layoffs"],
      trend_min_strength: "strong",
      has_new: true,
      watched: true,
      min_priority: 40,
      q: "dhl",
      sort: "priority:desc",
    })
  })

  it("drops the priority floor for ruled-out companies, which all score 0", () => {
    expect(
      leadFilterParams(SERVICE, read("tier=disqualified&min=40"))
    ).not.toHaveProperty("min_priority")
  })

  it("maps 'From analysis' to run_id, run_ids or analyzed_within", () => {
    expect(leadFilterParams(SERVICE, read("run=r1"))).toMatchObject({
      run_id: "r1",
    })
    expect(
      leadFilterParams(SERVICE, read("runs=2"), ["r3", "r2", "r1"])
    ).toMatchObject({ run_ids: ["r3", "r2"] })
    expect(leadFilterParams(SERVICE, read("within=week"))).toMatchObject({
      analyzed_within: "week",
    })
    expect(read("runs=99").from).toEqual({ kind: "last", count: 10 })
    expect(read("within=year").from).toEqual({ kind: "none" })
  })
})

describe("rows still being analyzed", () => {
  const row = (name: string, status: "queued" | "running" | "done" | null) => ({
    name,
    analysis_status: status,
  })

  it("come first whatever the sort", () => {
    const ordered = analyzingFirst([
      row("a", "done"),
      row("b", "running"),
      row("c", null),
      row("d", "queued"),
    ])
    expect(ordered.map((item) => item.name)).toEqual(["b", "d", "a", "c"])
  })

  it("keep the list polling every 5 s, and stop it once they are done", () => {
    expect(pollInterval([row("a", "done"), row("b", "queued")])).toBe(POLL_MS)
    expect(pollInterval([row("a", "done"), row("b", null)])).toBe(false)
    expect(pollInterval(undefined)).toBe(false)
  })
})
