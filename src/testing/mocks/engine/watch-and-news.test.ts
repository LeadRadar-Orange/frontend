import { describe, expect, it } from "vitest"

import { USER_SALES_ID } from "../data/ids"
import { db } from "../db"
import {
  autoWatch,
  newCompanyCandidates,
  unwatchCompany,
  watchCompany,
  watchedCompanyIds,
} from "./alerts"
import { hookFor } from "./hook"

const company = () => db.companies.find((c) => !c.is_tracked)!

describe("watch (backend ТЗ B1, B4)", () => {
  it("switches the company's re-checks back on: a watched company must produce signals", () => {
    const paused = company()
    watchCompany(db, USER_SALES_ID, paused)
    expect(paused.is_tracked).toBe(true)
    expect(watchedCompanyIds(db, USER_SALES_ID).has(paused.id)).toBe(true)
  })

  it("auto-watches once, and never again after the user switched the watch off", () => {
    const target = company()
    expect(autoWatch(db, USER_SALES_ID, target)).toBe(true)
    expect(autoWatch(db, USER_SALES_ID, target)).toBe(false)
    unwatchCompany(db, USER_SALES_ID, target.id)
    expect(autoWatch(db, USER_SALES_ID, target)).toBe(false)
    expect(watchedCompanyIds(db, USER_SALES_ID).has(target.id)).toBe(false)
  })
})

describe("hook (backend ТЗ B3)", () => {
  const reason = (
    text: string,
    polarity: "positive" | "negative" | "fit" | "data_gap",
    id: string | null = null
  ) => ({
    text,
    polarity,
    signal_id: id,
    source_name: null,
    url: null,
    date: null,
  })

  it("says why them from the strongest signals and why the score is not higher", () => {
    const hook = hookFor({
      companyName: "DHL Group",
      priority: 82.6,
      disqualified: false,
      why_now: [
        reason("Hiring 6 automation engineers", "positive", "s1"),
        reason("RPA already handles order entry", "negative", "s2"),
      ],
    })
    expect(hook.hook).toBe(
      "DHL Group is moving: hiring 6 automation engineers. Scored 83, not higher: RPA already handles order entry."
    )
    expect(hook.hook_signal_ids).toEqual(["s1", "s2"])
  })

  it("names the rule that ruled a lead out", () => {
    expect(
      hookFor({
        companyName: "Aegis",
        priority: 0,
        disqualified: true,
        why_now: [],
        rule_hits: [
          {
            rule_id: "r1",
            name: "Competitor",
            kind: "list",
            action: "exclude",
            cap_value: null,
          },
        ],
      }).hook
    ).toBe("Ruled out by your rule “Competitor”.")
  })
})

describe("notifications (backend ТЗ B2, B5)", () => {
  it("keeps the signal the notification was sent for", () => {
    const sent = db.notifications.find((n) => n.kind === "signal")
    expect(sent?.signal).toMatchObject({
      id: expect.any(String),
      quote: expect.any(String),
      source_name: expect.any(String),
    })
    const tier = db.notifications.find((n) => n.kind === "tier")
    expect(tier?.tier_change?.hook).toMatch(/Scored \d+/)
  })

  it("marks the first notification about a company the news brought in", () => {
    const fresh = db.notifications.filter((n) => n.new_company)
    expect(fresh).toHaveLength(1)
    const found = db.companies.find((c) => c.id === fresh[0].company_id)
    expect(found?.origin).toBe("news")
  })

  it("counts candidates outside the list only for a signal rule that asks for them", () => {
    const scope = {
      company_ids: null,
      service_ids: null,
      countries: null,
      industries: null,
      employees_min: 1,
      employees_max: null,
    }
    const trigger = {
      kind: "signal" as const,
      min_strength: "moderate" as const,
    }
    expect(newCompanyCandidates(db, { scope, trigger })).toEqual([])
    const found = newCompanyCandidates(db, {
      scope: { ...scope, include_new_companies: true },
      trigger,
    })
    const known = new Set(db.companies.map((c) => c.domain))
    expect(found.every((c) => !known.has(c.domain))).toBe(true)
  })
})
