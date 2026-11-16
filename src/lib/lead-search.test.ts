import { afterEach, describe, expect, it } from "vitest"

import {
  describeSearch,
  emptySearch,
  isEmptySearch,
  leadsHref,
  readRecentSearches,
  readSearch,
  rememberSearch,
  searchName,
} from "@/lib/lead-search"

const names = {
  country: (code: string) => ({ DE: "Germany", AT: "Austria" })[code] ?? code,
  industry: (id: string) => ({ logistics: "Logistics" })[id] ?? id,
}

afterEach(() => window.localStorage.clear())

describe("lead search in the URL", () => {
  it("round-trips through /leads parameters", () => {
    const href = leadsHref({
      serviceId: "svc",
      trends: ["hiring", "layoffs"],
      temperature: "moderate",
      countries: ["DE", "AT"],
      industries: ["logistics"],
      tier: "hot",
      onlyNew: true,
      watched: true,
      q: " dhl ",
    })
    expect(href).toBe(
      "/leads?service=svc&tier=hot&trend=hiring%2Clayoffs&temp=moderate&country=DE%2CAT&industry=logistics&new=1&watched=1&q=dhl"
    )
    const search = readSearch(new URL(href, "http://x").searchParams)
    expect(search).toEqual({
      serviceId: "svc",
      trends: ["hiring", "layoffs"],
      temperature: "moderate",
      countries: ["DE", "AT"],
      industries: ["logistics"],
      tier: "hot",
      onlyNew: true,
      watched: true,
      q: "dhl",
    })
  })

  it("ignores unknown trends, tiers and temperatures", () => {
    const search = readSearch(
      new URLSearchParams("trend=hiring,nonsense&tier=lukewarm&temp=boiling")
    )
    expect(search.trends).toEqual(["hiring"])
    expect(search.tier).toBeNull()
    expect(search.temperature).toBeNull()
  })

  it("keeps an empty search as the plain list", () => {
    expect(leadsHref({})).toBe("/leads")
    expect(isEmptySearch(emptySearch)).toBe(true)
  })
})

describe("describeSearch", () => {
  it("says in plain words why the list shows these leads", () => {
    const parts = describeSearch(
      {
        ...emptySearch,
        tier: "hot",
        trends: ["hiring", "layoffs", "cyber_incident"],
        temperature: "strong",
        countries: ["DE", "AT"],
        industries: ["logistics"],
        watched: true,
      },
      names
    )
    expect(parts).toEqual([
      "Hot leads",
      "Hiring, Layoffs or Cyber attack (Hot only)",
      "Germany or Austria",
      "Logistics",
      "companies you watch",
    ])
  })

  it("names an auto signal after the search", () => {
    expect(
      searchName(
        { ...emptySearch, trends: ["hiring"], countries: ["DE"] },
        names
      )
    ).toBe("Hiring · Germany")
    expect(searchName(emptySearch, names)).toBe("All new signals")
  })
})

describe("recent searches", () => {
  it("remembers the last five distinct searches, newest first", () => {
    for (const q of ["a", "b", "a", "c", "d", "e", "f"])
      rememberSearch("u1", { ...emptySearch, q })
    expect(readRecentSearches("u1")).toEqual([
      "q=f",
      "q=e",
      "q=d",
      "q=c",
      "q=a",
    ])
    expect(readRecentSearches("someone-else")).toEqual([])
  })

  it("does not remember an empty search", () => {
    rememberSearch("u1", emptySearch)
    expect(readRecentSearches("u1")).toEqual([])
  })
})
