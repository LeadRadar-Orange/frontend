import { describe, expect, it } from "vitest"

import type { SignalDetectedEvent } from "@/api/generated/model"

import { matchEvent } from "./alerts"

const COMPANY = "00000000-0000-4000-8000-000c00000002"
const SERVICE = "00000000-0000-4000-8000-000300000001"

function signal(
  category: SignalDetectedEvent["payload"]["category"],
  strength: SignalDetectedEvent["payload"]["strength"]
): SignalDetectedEvent {
  return {
    id: "00000000-0000-4000-8000-00e000000001",
    type: "signal.detected",
    created_at: "2026-09-26T08:00:00Z",
    processed_at: null,
    payload: {
      signal_id: "00000000-0000-4000-8000-005100000001",
      company_id: COMPANY,
      company_name: "DHL Group",
      domain: "dhl.com",
      service_id: SERVICE,
      service_name: "Intelligent Automation",
      run_id: null,
      question_id: "00000000-0000-4000-8000-000400000001",
      question_key: "ia_hiring",
      weight: "high",
      category,
      polarity: "positive",
      strength,
      confidence: 0.9,
      summary: "Hiring 6 automation engineers.",
      quote: "We are hiring 6 automation engineers.",
      url: null,
      source_name: "Workday careers",
    },
  }
}

const rule = (fields: Partial<Parameters<typeof matchEvent>[0]> = {}) => ({
  org_id: "org",
  user_id: "u1",
  is_active: true,
  channels: ["inapp" as const],
  email_frequency: "instant" as const,
  scope: { company_ids: null, service_ids: null },
  trigger: { kind: "signal" as const },
  ...fields,
})

const dhl = {
  country_code: "DE",
  industry_ids: ["logistics"],
  employees: 590000,
}

describe("mock alert matching (backend alerts/service.py)", () => {
  it("fires per category only at or above its temperature", () => {
    const hotHiring = rule({
      trigger: { kind: "signal", levels: { hiring: "strong" } },
    })
    expect(matchEvent(hotHiring, signal("hiring", "moderate"), dhl)).toBeNull()
    expect(
      matchEvent(hotHiring, signal("hiring", "strong"), dhl)
    ).toMatchObject({
      trend_kind: "hiring",
      category: "hiring",
      strength: "strong",
    })
    expect(matchEvent(hotHiring, signal("incident", "strong"), dhl)).toBeNull()
  })

  it("limits companies by market, industry and size like an ICP", () => {
    const dach = rule({
      scope: {
        company_ids: null,
        service_ids: [SERVICE],
        countries: ["DE", "AT", "CH"],
        industries: ["logistics"],
        employees_min: 1000,
        employees_max: null,
      },
    })
    expect(matchEvent(dach, signal("hiring", "weak"), dhl)).not.toBeNull()
    expect(
      matchEvent(dach, signal("hiring", "weak"), { ...dhl, country_code: "FR" })
    ).toBeNull()
    expect(
      matchEvent(dach, signal("hiring", "weak"), { ...dhl, employees: null })
    ).toBeNull()
    expect(matchEvent(dach, signal("hiring", "weak"), null)).toBeNull()
  })

  it("renders the notification like the backend", () => {
    const draft = matchEvent(rule(), signal("hiring", "moderate"), dhl)
    expect(draft?.title).toBe(
      "Hiring at DHL Group: Hiring 6 automation engineers."
    )
    expect(draft?.url).toContain(`/companies/${COMPANY}?service=${SERVICE}`)
  })
})
