import { describe, expect, it } from "vitest"

import type { NotificationRow } from "@/api/extra"

import { notificationDetail } from "./notification-detail"

function row(fields: Partial<NotificationRow>): NotificationRow {
  return {
    id: "n1",
    rule_id: "r1",
    event_id: "e1",
    company_id: "c1",
    service_id: "s1",
    kind: "signal",
    trend_kind: "hiring",
    category: "hiring",
    strength: "strong",
    title: "Hiring at DHL Group: Hiring 6 automation engineers",
    body: [
      "Hiring 6 automation engineers",
      '"We are hiring 6 automation engineers in Bonn." — Workday careers',
      "Why it matters: hiring for these roles usually means budget for tooling.",
    ].join("\n"),
    url: "http://localhost/companies/c1",
    created_at: "2026-09-26T08:00:00Z",
    read_at: null,
    delivered: {},
    signal: null,
    tier_change: null,
    new_company: false,
    ...fields,
  }
}

describe("notificationDetail", () => {
  it("uses the signal snapshot when the backend sends it: quote, link, why it matters and the vote", () => {
    const detail = notificationDetail(
      row({
        signal: {
          id: "sig1",
          summary: "Hiring 6 automation engineers",
          quote: "We are hiring 6 automation engineers in Bonn.",
          source_name: "Workday careers",
          source_url: "https://careers.example/123",
          event_date: "2026-09-20",
          polarity: "positive",
          why_it_matters: "Hiring for these roles means budget.",
          my_feedback: "correct",
        },
      })
    )
    expect(detail.gist).toBe("Hiring 6 automation engineers")
    expect(detail.quote).toEqual({
      text: "We are hiring 6 automation engineers in Bonn.",
      source: "Workday careers",
      url: "https://careers.example/123",
      date: "2026-09-20",
    })
    expect(detail.whyItMatters).toBe("Hiring for these roles means budget.")
    expect(detail.signalId).toBe("sig1")
    expect(detail.myFeedback).toBe("correct")
    expect(detail.lines).toEqual([])
  })

  it("reads an older notification's body line by line; without a signal id there is nothing to vote on", () => {
    const detail = notificationDetail(row({}))
    expect(detail.gist).toBe("Hiring 6 automation engineers")
    expect(detail.quote).toEqual({
      text: "We are hiring 6 automation engineers in Bonn.",
      source: "Workday careers",
      url: null,
      date: null,
    })
    expect(detail.whyItMatters).toBe(
      "Hiring for these roles usually means budget for tooling."
    )
    expect(detail.signalId).toBeNull()
    expect(detail.lines).toEqual([])
  })

  it("shows a status change with its Hook and why-now lines, the Hook as the closed item's line", () => {
    const detail = notificationDetail(
      row({
        kind: "tier",
        trend_kind: null,
        body: "Tier warm → hot; priority 83 (fit 80, intent 70, risk 10).\nWhy now: Hiring.",
        tier_change: {
          tier_before: "warm",
          tier_after: "hot",
          priority: 83,
          why_now: [
            {
              text: "Hiring 6 automation engineers",
              polarity: "positive",
              signal_id: "sig1",
              source_name: "Workday careers",
              url: null,
              date: null,
            },
          ],
          hook: "DHL Group is moving: hiring. Scored 83.",
        },
      })
    )
    expect(detail.gist).toBe("DHL Group is moving: hiring. Scored 83.")
    expect(detail.hook).toBe("DHL Group is moving: hiring. Scored 83.")
    expect(detail.tierChange).toEqual({ from: "warm", to: "hot", priority: 83 })
    expect(detail.whyNow).toHaveLength(1)
    expect(detail.lines).toEqual([])
  })

  it("falls back to the tier line and the Why now text of an older status change", () => {
    const detail = notificationDetail(
      row({
        kind: "tier",
        trend_kind: null,
        body: "Tier warm → hot; priority 83 (fit 80, intent 70, risk 10).\nWhy now: Hiring 6 engineers.",
      })
    )
    expect(detail.hook).toBeNull()
    expect(detail.gist).toBe("Why now: Hiring 6 engineers.")
    expect(detail.whyNowText).toBe("Hiring 6 engineers.")
    expect(detail.lines).toEqual([
      "Tier warm → hot; priority 83 (fit 80, intent 70, risk 10).",
    ])
  })

  it("keeps a hiring spike's counts and why it matters", () => {
    const detail = notificationDetail(
      row({
        kind: "jobs_threshold",
        body: "12 job postings appeared in the last 24 h (your threshold: 10).\nWhy it matters: hiring means budget.",
      })
    )
    expect(detail.gist).toBe(
      "12 job postings appeared in the last 24 h (your threshold: 10)."
    )
    expect(detail.whyItMatters).toBe("Hiring means budget.")
    expect(detail.signalId).toBeNull()
  })
})
