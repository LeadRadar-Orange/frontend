import { describe, expect, it } from "vitest"

import type { AlertRuleOut } from "@/api/generated/model"
import { emptySearch } from "@/lib/lead-search"

import {
  emptyForm,
  formFromRule,
  formFromSearch,
  formProblems,
  isWatchRule,
  ruleBodies,
  suggestedName,
  TOPIC_CARDS,
  watchedCompanyIds,
} from "./rule-form"

function rule(fields: Partial<AlertRuleOut>): AlertRuleOut {
  return {
    id: "r1",
    user_id: "u1",
    name: "Rule",
    is_active: true,
    channels: ["inapp"],
    email_frequency: "instant",
    scope: { company_ids: null, service_ids: null },
    trigger: { kind: "signal" },
    created_at: "2026-09-26T08:00:00Z",
    updated_at: "2026-09-26T08:00:00Z",
    ...fields,
  }
}

const baseScope = {
  company_ids: null,
  service_ids: ["svc"],
  countries: null,
  industries: null,
  employees_min: null,
  employees_max: null,
}

describe("ruleBodies: one AlertRuleIn per kind of event", () => {
  it("turns ticked topic cards into one signal rule with their trend kinds", () => {
    const bodies = ruleBodies({
      ...emptyForm("svc"),
      name: "  Cuts and attacks ",
      topics: ["cuts", "cyber"],
    })
    expect(bodies).toEqual([
      {
        name: "Cuts and attacks",
        is_active: true,
        channels: ["inapp", "email"],
        email_frequency: "twice_daily",
        scope: baseScope,
        trigger: {
          kind: "signal",
          categories: ["layoffs", "cost_cutting", "cyber_incident"],
          min_strength: null,
          polarity: null,
        },
      },
    ])
  })

  it.each(TOPIC_CARDS)("maps the card “$title” to its trend kinds", (card) => {
    const [body] = ruleBodies({
      ...emptyForm("svc"),
      name: card.title,
      topics: [card.id],
    })
    expect(body.trigger).toMatchObject({
      kind: "signal",
      categories: card.trends,
    })
  })

  it("sets min_strength=strong for “Only strong signals” and in-app only without e-mail", () => {
    const [body] = ruleBodies({
      ...emptyForm("svc"),
      name: "Hiring",
      topics: ["hiring"],
      strongOnly: true,
      email: false,
    })
    expect(body.channels).toEqual(["inapp"])
    expect(body.trigger).toEqual({
      kind: "signal",
      categories: ["hiring"],
      min_strength: "strong",
      polarity: null,
    })
  })

  it("makes “A lead becomes Hot” a tier rule and the hiring spike a jobs_threshold rule", () => {
    const bodies = ruleBodies({
      ...emptyForm("svc"),
      name: "Both",
      becomesHot: true,
      hiringSpike: true,
      jobsMin: 25,
    })
    expect(bodies.map((body) => body.trigger)).toEqual([
      { kind: "tier", tier_to: ["hot"] },
      { kind: "jobs_threshold", jobs_min: 25, jobs_window_h: 24 },
    ])
  })

  it("scopes to the picked companies, or to the watched ones", () => {
    const picked = ruleBodies({
      ...emptyForm("svc"),
      name: "Picked",
      topics: ["growth"],
      companyMode: "specific",
      companyIds: ["c1", "c2"],
    })
    expect(picked[0].scope?.company_ids).toEqual(["c1", "c2"])

    const watched = ruleBodies(
      {
        ...emptyForm("svc"),
        name: "Watched",
        topics: ["growth"],
        companyMode: "watched",
      },
      ["w1"]
    )
    expect(watched[0].scope?.company_ids).toEqual(["w1"])
    expect(watched[0].scope?.service_ids).toEqual(["svc"])
  })
})

describe("suggestedName", () => {
  it("names the rule from the choices", () => {
    expect(
      suggestedName(
        { ...emptyForm("svc"), topics: ["cyber"] },
        () => "DHL Group"
      )
    ).toBe("They get hit by a cyber attack · all companies")
    expect(
      suggestedName(
        {
          ...emptyForm("svc"),
          becomesHot: true,
          companyMode: "specific",
          companyIds: ["c1"],
        },
        () => "DHL Group"
      )
    ).toBe("A lead becomes Hot · DHL Group")
  })
})

describe("formFromSearch", () => {
  it("turns the search's topics and strength into cards and the switch", () => {
    const form = formFromSearch(
      {
        ...emptySearch,
        serviceId: "svc",
        trends: ["hiring", "ai_automation"],
        temperature: "strong",
        watched: true,
      },
      null
    )
    expect(form.topics).toEqual(["hiring", "ai"])
    expect(form.strongOnly).toBe(true)
    expect(form.companyMode).toBe("watched")
    expect(form.serviceId).toBe("svc")
  })

  it("makes a Hot-only search “A lead becomes Hot”", () => {
    const form = formFromSearch({ ...emptySearch, tier: "hot" }, "svc")
    expect(form.becomesHot).toBe(true)
    expect(form.topics).toEqual([])
  })
})

describe("formFromRule", () => {
  it("reads a saved signal rule back into cards", () => {
    const form = formFromRule(
      rule({
        channels: ["inapp"],
        scope: { company_ids: ["w1", "w2"], service_ids: ["svc"] },
        trigger: {
          kind: "signal",
          categories: ["layoffs", "leadership_change"],
          min_strength: "strong",
        },
      }),
      ["w1", "w2"]
    )
    expect(form).toMatchObject({
      companyMode: "watched",
      companyIds: ["w1", "w2"],
      topics: ["cuts", "boss"],
      strongOnly: true,
      email: false,
      serviceId: "svc",
    })
  })

  it("reads rules made with per-category levels", () => {
    const form = formFromRule(
      rule({ trigger: { kind: "signal", levels: { incident: "weak" } } })
    )
    expect(form.topics).toEqual(["cyber"])
  })

  it("reads tier and jobs rules", () => {
    expect(
      formFromRule(rule({ trigger: { kind: "tier", tier_to: ["hot"] } }))
    ).toMatchObject({ becomesHot: true })
    expect(
      formFromRule(
        rule({
          trigger: { kind: "jobs_threshold", jobs_min: 40, jobs_window_h: 24 },
        })
      )
    ).toMatchObject({ hiringSpike: true, jobsMin: 40 })
  })
})

describe("formProblems", () => {
  it("explains what is missing in plain words", () => {
    expect(
      formProblems({
        ...emptyForm(null),
        companyMode: "specific",
      })
    ).toEqual([
      "Give the auto signal a name.",
      "Pick at least one thing to tell you about.",
      "Pick at least one company, or choose all companies.",
    ])
  })
})

describe("watch rules", () => {
  it("recognises the one-click company watch and lists the watched companies", () => {
    const watch = rule({ scope: { company_ids: ["c1"], service_ids: null } })
    const custom = rule({
      id: "r2",
      scope: { company_ids: ["c1"], service_ids: null },
      trigger: { kind: "signal", categories: ["hiring"] },
    })
    expect(isWatchRule(watch)).toBe(true)
    expect(isWatchRule(custom)).toBe(false)
    expect(watchedCompanyIds([watch, custom])).toEqual(["c1"])
  })
})

describe("companies like my ideal customer (backend ТЗ B5)", () => {
  const like = {
    ...emptyForm("svc"),
    name: "Growth · Central Europe",
    companyMode: "like" as const,
    countries: ["PL", "CZ"],
    industries: ["banking"],
    employeesMin: 1000,
    topics: ["growth" as const],
    becomesHot: true,
  }

  it("narrows every rule by market, industry and size; only the topic rule brings in companies from the news", () => {
    const [topics, hot] = ruleBodies({ ...like, newCompanies: true })
    const icp = {
      company_ids: null,
      service_ids: ["svc"],
      countries: ["PL", "CZ"],
      industries: ["banking"],
      employees_min: 1000,
      employees_max: null,
    }
    expect(topics.scope).toEqual({ ...icp, include_new_companies: true })
    // A market-wide rule skips weak hints and sends one e-mail a day.
    expect(topics.trigger.min_strength).toBe("moderate")
    expect(topics.email_frequency).toBe("daily")
    expect(hot.scope).toEqual(icp)
    expect(hot.email_frequency).toBe("twice_daily")
  })

  it("never sends the news flag when it is off, so a backend without it accepts the rule", () => {
    const [topics] = ruleBodies({ ...like, newCompanies: false })
    expect(topics.scope).not.toHaveProperty("include_new_companies")
    expect(topics.trigger.min_strength).toBeNull()
  })

  it("keeps “only strong signals” when the news flag is on", () => {
    const [topics] = ruleBodies({
      ...like,
      newCompanies: true,
      strongOnly: true,
    })
    expect(topics.trigger.min_strength).toBe("strong")
  })

  it("needs a filter, a sane size range and a topic for the news", () => {
    expect(
      formProblems({
        ...like,
        countries: [],
        industries: [],
        employeesMin: null,
        newCompanies: true,
        topics: [],
      })
    ).toEqual([
      "Pick a market, an industry or a company size for companies like your ideal customer.",
      "New companies come from news about the topics in step 2: tick at least one.",
    ])
    expect(
      formProblems({ ...like, employeesMin: 5000, employeesMax: 100 })
    ).toEqual(["The smallest company size must not exceed the largest."])
  })

  it("reads a rule with filters back as “companies like my ideal customer”", () => {
    const form = formFromRule({
      ...rule({ trigger: { kind: "signal", categories: ["growth"] } }),
      scope: {
        company_ids: null,
        service_ids: ["svc"],
        countries: ["RO"],
        industries: null,
        employees_min: 1000,
        employees_max: null,
        include_new_companies: true,
      },
    })
    expect(form).toMatchObject({
      companyMode: "like",
      countries: ["RO"],
      industries: [],
      employeesMin: 1000,
      employeesMax: null,
      newCompanies: true,
    })
  })

  it("carries a search's market and industry into the rule, without the news", () => {
    const form = formFromSearch(
      { ...emptySearch, countries: ["DE"], industries: ["logistics"] },
      "svc"
    )
    expect(form).toMatchObject({
      companyMode: "like",
      countries: ["DE"],
      industries: ["logistics"],
      newCompanies: false,
    })
  })

  it("names the rule after the news too", () => {
    expect(suggestedName({ ...like, newCompanies: true }, () => "")).toBe(
      "They grow or invest, A lead becomes Hot · companies like my ideal customer, new ones too"
    )
  })
})
