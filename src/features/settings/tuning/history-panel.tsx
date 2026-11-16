import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { apiPaths, invalidateApi } from "@/api/cache"
import {
  useListHistory,
  useRevertRevision,
} from "@/api/generated/config/config"
import type {
  ConfigRevisionOut,
  ConfigRevisionOutBefore,
  ListHistoryEntity,
} from "@/api/generated/model"
import { SectionCard } from "@/components/common/section-card"
import { ErrorState } from "@/components/common/states"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { tuningCopy } from "@/features/settings/tuning/copy"
import { relativeTime } from "@/lib/format"

const { history: copy } = tuningCopy

const verbs = {
  create: "created",
  update: "changed",
  delete: "turned off",
  revert: "reverted",
} as const

function textOf(value: ConfigRevisionOutBefore) {
  if (!value || typeof value.text !== "string") return null
  return value.text
}

function subjectOf(revision: ConfigRevisionOut) {
  if (revision.entity === "icp") return "ICP"
  const text = textOf(revision.after) ?? textOf(revision.before)
  if (!text) return "a question"
  const short = text.length > 80 ? `${text.slice(0, 77)}…` : text
  return `“${short}”`
}

function sentence(revision: ConfigRevisionOut) {
  const who = revision.user_name ?? "Someone"
  const role = revision.user_role ? ` (${revision.user_role})` : ""
  const fields = revision.changed_fields.length
    ? `: ${revision.changed_fields.join(", ")}`
    : ""
  const impact =
    revision.impact && revision.impact.tier_changes > 0
      ? ` · ${copy.leadsChanged(revision.impact.tier_changes)}`
      : ""
  return `${who}${role} ${verbs[revision.action]} ${subjectOf(revision)}${fields}${impact}`
}

function formatValue(value: unknown) {
  if (value == null || value === "") return "—"
  if (typeof value === "string" || typeof value === "number")
    return String(value)
  if (typeof value === "boolean") return value ? "yes" : "no"
  return JSON.stringify(value)
}

function fieldValue(record: ConfigRevisionOutBefore, field: string) {
  if (!record) return null
  return record[field]
}

function RevisionRow({
  revision,
  pending,
  onRevert,
}: {
  revision: ConfigRevisionOut
  pending: boolean
  onRevert: () => void
}) {
  const [open, setOpen] = useState(false)
  const canDiff = revision.changed_fields.length > 0
  return (
    <li className="flex flex-col gap-2 border-b border-subtle py-3 last:border-b-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="m-0 min-w-0 flex-1 text-sm leading-[1.45]">
          {sentence(revision)}
          <span className="text-muted-foreground">
            {" "}
            · {relativeTime(revision.created_at)}
          </span>
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={onRevert}
        >
          {pending ? <Spinner className="size-3.5" /> : null}
          {pending ? copy.reverting : copy.revert}
        </Button>
      </div>
      {canDiff ? (
        <div>
          <button
            type="button"
            className="text-xs font-semibold text-foreground underline"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? copy.hide : copy.show}
          </button>
          {open ? (
            <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0">
              {revision.changed_fields.map((field) => (
                <li key={field} className="text-xs leading-[1.45]">
                  <span className="font-mono text-muted-foreground">
                    {field}
                  </span>{" "}
                  <span className="text-muted-foreground">
                    {formatValue(fieldValue(revision.before, field))}
                  </span>
                  <span className="px-1 text-muted-foreground">→</span>
                  <span>{formatValue(fieldValue(revision.after, field))}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </li>
  )
}

/** Newest config revisions for one service, optionally one question or the ICP. */
export function HistoryPanel({
  serviceId,
  entity,
  entityId,
  compact = false,
  anchor = false,
}: {
  serviceId: string
  entity: ListHistoryEntity
  entityId?: string
  compact?: boolean
  /** `id="history"` so activity-feed links can scroll here. */
  anchor?: boolean
}) {
  const queryClient = useQueryClient()
  const history = useListHistory(
    serviceId,
    {
      entity: entity ?? undefined,
      entity_id: entityId,
      limit: compact ? 10 : 50,
    },
    { query: { enabled: !!serviceId } }
  )
  const revert = useRevertRevision({
    mutation: {
      onSuccess: () => {
        toast.success(copy.reverted)
        void invalidateApi(
          queryClient,
          apiPaths.leads,
          apiPaths.activity,
          apiPaths.services,
          apiPaths.questions
        )
      },
    },
  })
  const rows = history.data ?? []

  return (
    <SectionCard
      id={anchor ? "history" : undefined}
      title={copy.title}
      className={compact ? "scroll-mt-4 p-4" : "scroll-mt-4"}
    >
      {history.isPending ? (
        <p className="m-0 inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner className="size-3.5" />
          {copy.title}
        </p>
      ) : history.error ? (
        <ErrorState
          title={copy.loadError}
          error={history.error}
          onRetry={() => void history.refetch()}
        />
      ) : rows.length === 0 ? (
        <p className="m-0 text-sm text-muted-foreground">{copy.empty}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {rows.map((revision) => (
            <RevisionRow
              key={revision.id}
              revision={revision}
              pending={revert.isPending && revert.variables?.id === revision.id}
              onRevert={() => revert.mutate({ id: revision.id })}
            />
          ))}
        </ul>
      )}
    </SectionCard>
  )
}
