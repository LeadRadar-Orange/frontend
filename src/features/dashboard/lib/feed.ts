import { differenceInCalendarDays, format, isSameDay } from "date-fns"

import type {
  ConfigChangedEvent,
  CrmPushedEvent,
  DomainEventOut,
  FeedbackCreatedEvent,
  LeadTierChangedEvent,
  RunFinishedEvent,
  SignalDetectedEvent,
} from "@/api/generated/model"

import { dashboardCopy } from "../copy"

type Base = { id: string; createdAt: string }

export type FeedEntry =
  | (Base & { type: "signal"; event: SignalDetectedEvent })
  | (Base & { type: "tier"; event: LeadTierChangedEvent })
  | (Base & { type: "run"; event: RunFinishedEvent })
  /** `event` is the newest vote of the group, `count` the number of grouped votes. */
  | (Base & { type: "feedback"; event: FeedbackCreatedEvent; count: number })
  | (Base & { type: "crm"; event: CrmPushedEvent })
  | (Base & { type: "config"; event: ConfigChangedEvent })

/**
 * Events written before the payload nested `progress` carry the counts at the top level; an event with no
 * counts at all cannot be described, so it is left out of the feed instead of breaking it.
 */
function withProgress(event: RunFinishedEvent): RunFinishedEvent | null {
  const payload = event.payload as RunFinishedEvent["payload"] &
    Partial<RunFinishedEvent["payload"]["progress"]>
  if (payload.progress) return event
  if (typeof payload.total !== "number") return null
  const progress = {
    total: payload.total,
    done: payload.done ?? 0,
    failed: payload.failed ?? 0,
    paused: payload.paused ?? 0,
  }
  return {
    ...event,
    payload: { ...payload, progress },
  } as RunFinishedEvent
}

const sameVote = (a: FeedbackCreatedEvent, b: FeedbackCreatedEvent) =>
  a.payload.user_id === b.payload.user_id &&
  a.payload.service_id === b.payload.service_id &&
  a.payload.verdict === b.payload.verdict &&
  a.payload.target_type === b.payload.target_type &&
  isSameDay(new Date(a.created_at), new Date(b.created_at))

/**
 * Events arrive newest first. Consecutive votes of one person with the same verdict, target type and service on
 * the same day read as one item ("marked 3 signals as wrong"). Event types the UI does not know are skipped.
 */
export function buildFeed(events: DomainEventOut[]): FeedEntry[] {
  const feed: FeedEntry[] = []
  for (const event of events) {
    const base = { id: event.id, createdAt: event.created_at }
    switch (event.type) {
      case "signal.detected":
        feed.push({ ...base, type: "signal", event })
        break
      case "lead.tier_changed":
        feed.push({ ...base, type: "tier", event })
        break
      case "run.finished": {
        const normalized = withProgress(event)
        if (normalized) feed.push({ ...base, type: "run", event: normalized })
        break
      }
      case "crm.pushed":
        feed.push({ ...base, type: "crm", event })
        break
      case "config.changed":
        feed.push({ ...base, type: "config", event })
        break
      case "feedback.created": {
        const previous = feed.at(-1)
        if (previous?.type === "feedback" && sameVote(previous.event, event))
          previous.count += 1
        else feed.push({ ...base, type: "feedback", event, count: 1 })
        break
      }
    }
  }
  return feed
}

export type FeedDay = { key: string; label: string; entries: FeedEntry[] }

/** "Today", "Yesterday", then "Tuesday, 23 September": the feed in day groups, newest first. */
export function groupByDay(entries: FeedEntry[], now = Date.now()): FeedDay[] {
  const days: FeedDay[] = []
  for (const entry of entries) {
    const date = new Date(entry.createdAt)
    const key = format(date, "yyyy-MM-dd")
    let day = days.at(-1)
    if (!day || day.key !== key) {
      const age = differenceInCalendarDays(now, date)
      day = {
        key,
        label:
          age <= 0
            ? dashboardCopy.feed.today
            : age === 1
              ? dashboardCopy.feed.yesterday
              : format(date, "EEEE, d MMMM"),
        entries: [],
      }
      days.push(day)
    }
    day.entries.push(entry)
  }
  return days
}
