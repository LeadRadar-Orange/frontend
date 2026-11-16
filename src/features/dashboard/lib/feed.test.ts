import { describe, expect, it } from "vitest"

import type { DomainEventOut } from "@/api/generated/model"

import { buildFeed } from "./feed"

const runFinished = (payload: Record<string, unknown>, id = "e1") =>
  ({
    id,
    type: "run.finished",
    payload,
    created_at: "2026-09-26T14:14:35Z",
    processed_at: null,
  }) as unknown as DomainEventOut

describe("buildFeed run.finished", () => {
  it("reads the counts of events written before progress was nested", () => {
    const [entry] = buildFeed([
      runFinished({ run_id: "r", status: "succeeded", done: 5, total: 5 }),
    ])
    expect(entry.type === "run" && entry.event.payload.progress).toEqual({
      total: 5,
      done: 5,
      failed: 0,
      paused: 0,
    })
  })

  it("leaves out an event without any counts instead of breaking the feed", () => {
    const feed = buildFeed([
      runFinished({ run_id: "r", n: 4 }, "bad"),
      runFinished(
        {
          run_id: "r2",
          status: "failed",
          progress: { total: 2, done: 0, failed: 2, paused: 0 },
        },
        "good"
      ),
    ])
    expect(feed.map((entry) => entry.id)).toEqual(["good"])
  })

  it("keeps a settings change as its own feed item", () => {
    const feed = buildFeed([
      {
        id: "cfg",
        type: "config.changed",
        created_at: "2026-09-26T14:14:35Z",
        processed_at: null,
        payload: {
          revision_id: "rev",
          service_id: "svc",
          service_name: "Cloud",
          entity: "icp",
          entity_id: "icp1",
          action: "update",
          label: "ICP",
          changed_fields: ["countries"],
          user_id: "u",
          user_name: "Masha",
          user_role: "sales",
          impact: { rescored: 4, tier_changes: 3 },
        },
      } as DomainEventOut,
    ])
    expect(feed.map((entry) => entry.type)).toEqual(["config"])
  })
})
