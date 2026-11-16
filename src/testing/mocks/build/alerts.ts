/**
 * Seeded auto signals of the demo users and the notifications they produced from the seeded activity:
 * everything older than a day is read, the rest waits in the inbox.
 */
import { companyId, serviceIdOf } from "./evidence"
import { uuid, G, USER_ADMIN_ID, USER_SALES_ID } from "../data/ids"
import { iso } from "../data/time"
import { deliverEvent, evaluateJobsThresholds } from "../engine/alerts"
import type { AlertRuleRecord, DbState } from "../types"

const DAY_MS = 86_400_000

function rule(
  state: DbState,
  n: number,
  now: Date,
  fields: Omit<
    AlertRuleRecord,
    "id" | "org_id" | "created_at" | "updated_at" | "is_active"
  > & { is_active?: boolean }
): AlertRuleRecord {
  const created = iso(now.getTime() - 20 * DAY_MS + n * 60_000)
  return {
    id: uuid(G.runtime, 900_000 + n),
    org_id: state.org.id,
    is_active: true,
    created_at: created,
    updated_at: created,
    ...fields,
  }
}

export function seedAlerts(state: DbState, now: Date) {
  const ia = serviceIdOf("ia")
  const cyber = serviceIdOf("cyber")
  state.alertRules = [
    rule(state, 1, now, {
      user_id: USER_SALES_ID,
      name: "Hiring, new leaders and automation projects · Europe",
      channels: ["inapp", "email"],
      email_frequency: "twice_daily",
      scope: {
        company_ids: null,
        service_ids: [ia],
        countries: null,
        industries: null,
        employees_min: 1000,
        employees_max: null,
      },
      trigger: {
        kind: "signal",
        levels: {
          hiring: "moderate",
          leadership_change: "moderate",
          ai_automation: "strong",
          cost_efficiency: "strong",
        },
      },
    }),
    rule(state, 2, now, {
      user_id: USER_SALES_ID,
      name: "Leads that turn Hot",
      channels: ["inapp"],
      email_frequency: "instant",
      scope: { company_ids: null, service_ids: null },
      trigger: { kind: "tier", tier_to: ["hot"] },
    }),
    rule(state, 3, now, {
      user_id: USER_SALES_ID,
      name: "Vistula Bank S.A. — any signal",
      channels: ["inapp", "email"],
      email_frequency: "instant",
      scope: { company_ids: [companyId("vistula")], service_ids: null },
      trigger: { kind: "signal" },
    }),
    rule(state, 4, now, {
      user_id: USER_SALES_ID,
      name: "Hiring spike: 3+ job postings in a week",
      channels: ["inapp"],
      email_frequency: "instant",
      scope: { company_ids: null, service_ids: null },
      trigger: { kind: "jobs_threshold", jobs_min: 3, jobs_window_h: 168 },
    }),
    rule(state, 5, now, {
      user_id: USER_ADMIN_ID,
      name: "Cyber attacks · Benelux and DACH",
      channels: ["inapp", "email"],
      email_frequency: "daily",
      scope: {
        company_ids: null,
        service_ids: [cyber],
        countries: ["BE", "NL", "LU", "DE", "AT", "CH"],
        industries: null,
        employees_min: null,
        employees_max: null,
      },
      trigger: { kind: "signal", levels: { incident: "weak" } },
    }),
    rule(state, 6, now, {
      user_id: USER_SALES_ID,
      name: "Growth and new leaders · Central Europe · new companies from the news",
      channels: ["inapp", "email"],
      email_frequency: "daily",
      scope: {
        company_ids: null,
        service_ids: null,
        countries: ["PL", "CZ", "HU", "RO", "SK"],
        industries: null,
        employees_min: 1000,
        employees_max: null,
        include_new_companies: true,
      },
      trigger: {
        kind: "signal",
        categories: ["growth", "leadership_change", "ai_automation"],
        min_strength: "moderate",
      },
    }),
  ]

  state.notifications = []
  const events = [...state.events].sort((a, b) =>
    a.created_at.localeCompare(b.created_at)
  )
  for (const event of events) deliverEvent(state, event)
  evaluateJobsThresholds(state, new Date(now.getTime() - 5 * 3_600_000))
  const readBefore = now.getTime() - DAY_MS
  for (const notification of state.notifications) {
    if (Date.parse(notification.created_at) < readBefore)
      notification.read_at = iso(
        Date.parse(notification.created_at) + 3_600_000
      )
  }
}
