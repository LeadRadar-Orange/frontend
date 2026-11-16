/**
 * HubSpot add-on (backend core/modules/integrations/router.py): the status for the button and the manual
 * push of a lead. The mock "portal" answers after a short pause, like the real API (2–5 s).
 */
import type { HubSpotPushOutExtra } from "@/api/extra"
import type {
  CrmPushedEvent,
  HubSpotPushIn,
  HubSpotStatus,
} from "@/api/generated/model"

import { nextId } from "../data/ids"
import { isoNow } from "../data/time"
import { db } from "../db"
import { autoWatch } from "../engine/alerts"
import { currentScore } from "../engine/scoring"
import { processingDelay } from "../settings"
import { companyOrThrow } from "./accounts"
import { fail, json, pathUuid, route, validateBody } from "./http"

const PORTAL = "https://app-eu1.hubspot.com/contacts/149417238/record/0-2"

async function readOptionalJson(request: Request): Promise<unknown> {
  const text = await request.text()
  if (!text.trim()) return {}
  try {
    return JSON.parse(text)
  } catch {
    throw fail.validation([
      { loc: ["body", 0], msg: "JSON decode error", type: "json_invalid" },
    ])
  }
}

export const integrationHandlers = [
  route("get", "/integrations/hubspot", () =>
    json<HubSpotStatus>({ enabled: db.hubspotEnabled })
  ),

  route("post", "/leads/:companyId/push/hubspot", async (ctx) => {
    const body = validateBody<HubSpotPushIn>(
      await readOptionalJson(ctx.request),
      { service_id: { type: "uuid", nullable: true } },
      { forbidExtra: true }
    )
    if (!db.hubspotEnabled)
      throw fail.domain(
        503,
        "service_unavailable",
        "HubSpot integration is not configured"
      )
    const company = companyOrThrow(pathUuid(ctx, "companyId"))
    const score = body.service_id
      ? currentScore(db, company.id, body.service_id)
      : db.scores
          .filter((s) => s.company_id === company.id && s.is_current)
          .sort((a, b) => b.priority - a.priority)[0]
    if (!score)
      throw fail.conflict(
        "The lead has no score yet: analyze the company first"
      )
    await processingDelay(2_000)

    const created = !company.hubspot_company_id
    const hubspotId =
      company.hubspot_company_id ??
      String(449051202746 + db.companies.indexOf(company))
    const syncedAt = isoNow()
    company.hubspot_company_id = hubspotId
    company.hubspot_synced_at = syncedAt
    const tier = score.disqualified ? "disqualified" : score.tier
    const event: CrmPushedEvent = {
      id: nextId(db),
      type: "crm.pushed",
      created_at: syncedAt,
      processed_at: null,
      payload: {
        company_id: company.id,
        company_name: company.name,
        domain: company.domain,
        crm: "hubspot",
        created,
        tier,
        service_id: score.service_id,
        hubspot_company_id: hubspotId,
        record_url: `${PORTAL}/${hubspotId}`,
      },
    }
    db.events.push(event)
    return json<HubSpotPushOutExtra>({
      hubspot_company_id: hubspotId,
      created,
      note_id: String(522170431702 + db.events.length),
      record_url: `${PORTAL}/${hubspotId}`,
      synced_at: syncedAt,
      auto_watched: autoWatch(db, ctx.user.id, company),
    })
  }),
]
