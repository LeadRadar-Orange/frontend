/**
 * Config history for the mock (backend core/modules/config/tuning.py). Newest revision is first.
 * Preview itself is computed in the handler and is not stored.
 */
import type {
  ConfigChangedEvent,
  ConfigRevisionOut,
  ConfigRevisionOutAction,
  ConfigRevisionOutEntity,
} from "@/api/generated/model"

import { nextId } from "../data/ids"
import { isoNow } from "../data/time"
import { db } from "../db"
import type { UserRecord } from "../types"

type Snapshot = Record<string, unknown> | null

function asSnapshot(value: object | null): Snapshot {
  if (!value) return null
  return { ...value }
}

function textOf(value: Snapshot) {
  return value && typeof value.text === "string" ? value.text : null
}

export function diffFields(
  before: object,
  after: object,
  keys: readonly string[]
) {
  const left = before as Record<string, unknown>
  const right = after as Record<string, unknown>
  return keys.filter(
    (key) => JSON.stringify(left[key]) !== JSON.stringify(right[key])
  )
}

export function recordRevision(input: {
  serviceId: string
  entity: ConfigRevisionOutEntity
  entityId: string
  action: ConfigRevisionOutAction
  before: object | null
  after: object | null
  changedFields: string[]
  user: UserRecord
  revertedFrom?: string | null
}): ConfigRevisionOut {
  const before = asSnapshot(input.before)
  const after = asSnapshot(input.after)
  const service = db.services.find((item) => item.id === input.serviceId)
  const label =
    input.entity === "question" ? (textOf(after) ?? textOf(before)) : "ICP"
  const revision: ConfigRevisionOut = {
    id: nextId(db),
    service_id: input.serviceId,
    entity: input.entity,
    entity_id: input.entityId,
    action: input.action,
    before,
    after,
    changed_fields: input.changedFields,
    user_id: input.user.id,
    user_name: input.user.full_name ?? input.user.email,
    user_role: input.user.role,
    impact: null,
    reverted_from: input.revertedFrom ?? null,
    created_at: isoNow(),
  }
  db.revisions.unshift(revision)
  const event: ConfigChangedEvent = {
    id: nextId(db),
    type: "config.changed",
    created_at: revision.created_at,
    processed_at: null,
    payload: {
      revision_id: revision.id,
      service_id: input.serviceId,
      service_name: service?.name ?? null,
      entity: input.entity,
      entity_id: input.entityId,
      action: input.action,
      label,
      changed_fields: input.changedFields,
      user_id: input.user.id,
      user_name: revision.user_name,
      user_role: input.user.role,
      impact: null,
    },
  }
  db.events.push(event)
  return revision
}

function currentSnapshot(
  entity: ConfigRevisionOutEntity,
  entityId: string
): object | null {
  if (entity === "question") {
    const question = db.questions.find((item) => item.id === entityId)
    return question ? structuredClone(question) : null
  }
  const icp = db.icps.find((item) => item.id === entityId)
  return icp ? structuredClone(icp) : null
}

function applySnapshot(
  entity: ConfigRevisionOutEntity,
  entityId: string,
  serviceId: string,
  snapshot: Snapshot
) {
  if (entity === "question") {
    const index = db.questions.findIndex((item) => item.id === entityId)
    if (index < 0) return
    if (!snapshot) {
      db.questions[index] = {
        ...db.questions[index],
        is_active: false,
        updated_at: isoNow(),
      }
      return
    }
    db.questions[index] = {
      ...(snapshot as unknown as (typeof db.questions)[number]),
      id: entityId,
      service_id: serviceId,
    }
    return
  }
  const index = db.icps.findIndex(
    (item) => item.id === entityId || item.service_id === serviceId
  )
  if (!snapshot) {
    if (index >= 0) db.icps.splice(index, 1)
    return
  }
  const restored = {
    ...(snapshot as unknown as (typeof db.icps)[number]),
    id: entityId,
    service_id: serviceId,
  }
  if (index >= 0) db.icps[index] = restored
  else db.icps.push(restored)
}

/** Restores `before` and appends a new revision with action `revert`. */
export function revertRevision(
  id: string,
  user: UserRecord
): ConfigRevisionOut | null {
  const source = db.revisions.find((item) => item.id === id)
  if (!source) return null
  const current = currentSnapshot(source.entity, source.entity_id)
  applySnapshot(
    source.entity,
    source.entity_id,
    source.service_id,
    source.before
  )
  return recordRevision({
    serviceId: source.service_id,
    entity: source.entity,
    entityId: source.entity_id,
    action: "revert",
    before: current,
    after: source.before ? { ...source.before } : null,
    changedFields: source.changed_fields,
    user,
    revertedFrom: source.id,
  })
}
