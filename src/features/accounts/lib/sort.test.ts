import { describe, expect, it } from "vitest"

import {
  nextCompanySort,
  orderByLeadStatus,
} from "@/features/accounts/lib/sort"

describe("company column sort", () => {
  it("starts at A–Z for the name, then Z–A, then back to newest added", () => {
    expect(nextCompanySort(null, "name")).toBe("name:asc")
    expect(nextCompanySort("name:asc", "name")).toBe("name:desc")
    expect(nextCompanySort("name:desc", "name")).toBeNull()
  })

  it("starts large-to-small for employees and most-recent for last analyzed", () => {
    expect(nextCompanySort(null, "employees")).toBe("employees:desc")
    expect(nextCompanySort("employees:desc", "employees")).toBe("employees:asc")
    expect(nextCompanySort("employees:asc", "employees")).toBeNull()

    expect(nextCompanySort("name:asc", "last_analyzed_at")).toBe(
      "last_analyzed_at:desc"
    )
    expect(nextCompanySort(null, "priority")).toBe("priority:desc")
    expect(nextCompanySort("priority:desc", "priority")).toBe("priority:asc")
    expect(nextCompanySort("priority:asc", "priority")).toBeNull()
  })

  it("orders lead status by the priority in the cell, with unscored companies last when highest is first", () => {
    const rows = [
      { id: "cold", current_priority: 12 },
      { id: "none", current_priority: null },
      { id: "hot", current_priority: 91 },
    ]
    expect(orderByLeadStatus(rows, "desc").map((row) => row.id)).toEqual([
      "hot",
      "cold",
      "none",
    ])
    expect(orderByLeadStatus(rows, "asc").map((row) => row.id)).toEqual([
      "none",
      "cold",
      "hot",
    ])
  })
})
