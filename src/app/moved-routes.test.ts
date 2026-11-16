import { describe, expect, it } from "vitest"

import { redirectTarget } from "@/app/moved-routes"

describe("redirectTarget", () => {
  it.each([
    ["/home", "", "/", ""],
    ["/prospects", "?service=s1&tier=hot", "/leads", "?service=s1&tier=hot"],
    ["/leads/new", "?trend=hiring", "/leads", "?trend=hiring&filters=1"],
    ["/accounts", "", "/companies", ""],
    ["/accounts/discover", "?service=s1", "/companies", "?service=s1&find=1"],
    ["/companies/discover", "", "/companies", "?find=1"],
    ["/today", "", "/dashboard", ""],
    ["/activity", "?filter=signal", "/dashboard", "?filter=signal"],
    ["/runs", "", "/dashboard", ""],
    ["/runs/abc-123", "?service=s1", "/leads", "?service=s1&run=abc-123"],
    ["/alerts", "?tab=rules", "/auto-signals", "?tab=rules"],
  ])("%s%s → %s%s", (from, search, pathname, expected) => {
    expect(redirectTarget(from, search)).toEqual({ pathname, search: expected })
  })

  it.each(["/leads", "/companies", "/companies/abc", "/dashboard"])(
    "leaves %s alone",
    (pathname) => {
      expect(redirectTarget(pathname)).toBeNull()
    }
  )
})
