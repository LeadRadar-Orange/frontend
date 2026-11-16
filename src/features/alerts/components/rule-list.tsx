import {
  BellRingingIcon,
  BuildingsIcon,
  EnvelopeSimpleIcon,
  PencilSimpleIcon,
  TrashIcon,
} from "@phosphor-icons/react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { Link } from "react-router"
import { toast } from "sonner"

import { apiPaths, invalidateApi } from "@/api/cache"
import {
  previewAlertRule,
  useDeleteAlertRule,
  useUpdateAlertRule,
  useUnwatchCompanyEndpoint,
} from "@/api/generated/alerts/alerts"
import type { AlertRuleIn, AlertRuleOut } from "@/api/generated/model"
import { EmptyState, ErrorState } from "@/components/common/states"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { withService } from "@/hooks/use-current-service"

import { copy } from "../copy"
import {
  describeDelivery,
  describeScope,
  describeTrigger,
} from "../lib/describe-rule"
import { isWatchRule } from "../lib/rule-form"

export type RuleNames = Parameters<typeof describeTrigger>[1]

/** The saved rule as a request body, so POST /alerts/rules/preview can replay it over the last 30 days. */
function previewBody(rule: AlertRuleOut): AlertRuleIn {
  return {
    name: rule.name,
    is_active: true,
    channels: rule.channels,
    email_frequency: rule.email_frequency,
    scope: rule.scope,
    trigger: rule.trigger,
  }
}

/** "Would have alerted you N times in the last 30 days", replayed by the API. */
function LastMonth({ rule }: { rule: AlertRuleOut }) {
  const body = previewBody(rule)
  const preview = useQuery({
    queryKey: ["alert-preview", body],
    queryFn: ({ signal }) => previewAlertRule(body, { signal }),
    staleTime: 5 * 60_000,
    retry: false,
  })
  return (
    <span className="text-xs text-muted-foreground" aria-live="polite">
      {preview.data
        ? copy.rules.lastMonth(preview.data.count)
        : preview.isError
          ? null
          : copy.rules.lastMonthLoading}
    </span>
  )
}

function RuleCard({
  rule,
  names,
  watchedIds,
  onEdit,
}: {
  rule: AlertRuleOut
  names: RuleNames
  watchedIds: string[]
  onEdit: () => void
}) {
  const queryClient = useQueryClient()
  const [confirm, setConfirm] = useState(false)
  const refresh = () =>
    invalidateApi(queryClient, apiPaths.alerts, apiPaths.leads)
  const toggle = useUpdateAlertRule({
    mutation: {
      onSuccess: (updated) => {
        toast.success(
          updated.is_active ? copy.rules.resumed : copy.rules.paused
        )
        void refresh()
      },
    },
  })
  const remove = useDeleteAlertRule({
    mutation: {
      onSuccess: () => {
        toast.success(copy.rules.deleted)
        setConfirm(false)
        void refresh()
      },
    },
  })

  return (
    <li className="flex items-start gap-4 rounded-lg border border-border bg-card p-5">
      <Switch
        aria-label={copy.rules.toggle(rule.name)}
        checked={rule.is_active}
        disabled={toggle.isPending}
        onCheckedChange={(checked) =>
          toggle.mutate({ ruleId: rule.id, data: { is_active: checked } })
        }
        className="mt-1"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="text-[15px] font-semibold">{rule.name}</span>
        <span className="flex items-start gap-2 text-sm leading-snug">
          <BellRingingIcon
            size={16}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          {describeTrigger(rule, names)}
        </span>
        <span className="flex items-start gap-2 text-[13px] leading-snug text-text-secondary">
          <BuildingsIcon
            size={16}
            className="mt-px shrink-0"
            aria-hidden="true"
          />
          {describeScope(rule, names, watchedIds)}
        </span>
        <span className="flex items-start gap-2 text-[13px] leading-snug text-text-secondary">
          <EnvelopeSimpleIcon
            size={16}
            className="mt-px shrink-0"
            aria-hidden="true"
          />
          {describeDelivery(rule)}
        </span>
        <LastMonth rule={rule} />
      </div>
      <div className="flex shrink-0 gap-1.5">
        <Button variant="outline" size="sm" onClick={onEdit}>
          <PencilSimpleIcon aria-hidden="true" />
          {copy.rules.edit}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`${copy.rules.delete} ${rule.name}`}
          onClick={() => setConfirm(true)}
        >
          <TrashIcon aria-hidden="true" />
        </Button>
      </div>
      <AlertDialog
        open={confirm}
        onOpenChange={(open) => !remove.isPending && setConfirm(open)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {copy.rules.deleteTitle(rule.name)}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {copy.rules.deleteBody}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>
              {copy.rules.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => remove.mutate({ ruleId: rule.id })}
            >
              {copy.rules.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  )
}

function WatchedCompanies({
  rules,
  names,
  serviceId,
}: {
  rules: AlertRuleOut[]
  names: RuleNames
  serviceId: string | undefined
}) {
  const queryClient = useQueryClient()
  const unwatch = useUnwatchCompanyEndpoint({
    mutation: {
      onSuccess: () =>
        void invalidateApi(queryClient, apiPaths.alerts, apiPaths.leads),
    },
  })
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-border bg-card p-5">
      <h2 className="m-0 text-base font-bold">{copy.rules.watchingTitle}</h2>
      <p className="m-0 text-[13px] text-muted-foreground">
        {copy.rules.watchingBody}
      </p>
      <ul className="m-0 flex list-none flex-col p-0">
        {rules.map((rule) => {
          const companyId = rule.scope.company_ids?.[0] ?? ""
          return (
            <li
              key={rule.id}
              className="flex items-center justify-between gap-3 border-b border-subtle py-2 last:border-b-0"
            >
              <Link
                to={withService(`/companies/${companyId}`, serviceId)}
                className="text-sm font-medium text-foreground no-underline hover:text-link-hover"
              >
                {names.company(companyId)}
              </Link>
              <Button
                variant="ghost"
                size="sm"
                disabled={unwatch.isPending}
                onClick={() => unwatch.mutate({ id: companyId })}
              >
                {copy.rules.stopWatching}
              </Button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** The user's auto signals: the rules they built, and the companies they watch. */
export function RuleList({
  rules,
  error,
  onRetry,
  names,
  watchedIds,
  serviceId,
  onEdit,
  onCreate,
}: {
  rules: AlertRuleOut[] | undefined
  error: unknown
  onRetry: () => void
  names: RuleNames
  /** The companies the user watches: a rule scoped to exactly these reads "companies you watch". */
  watchedIds: string[]
  serviceId: string | undefined
  onEdit: (rule: AlertRuleOut) => void
  onCreate: () => void
}) {
  if (!rules && error)
    return (
      <ErrorState
        className="rounded-lg border border-border bg-card"
        title={copy.rules.loadError}
        error={error}
        onRetry={onRetry}
      />
    )
  if (!rules)
    return (
      <div className="flex flex-col gap-2.5" aria-hidden>
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-[132px] rounded-lg" />
        ))}
      </div>
    )

  const watches = rules.filter((rule) => isWatchRule(rule) && rule.is_active)
  const custom = rules.filter((rule) => !isWatchRule(rule))

  return (
    <div className="flex flex-col gap-4">
      {custom.length ? (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {custom.map((rule) => (
            <RuleCard
              key={rule.id}
              rule={rule}
              names={names}
              watchedIds={watchedIds}
              onEdit={() => onEdit(rule)}
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          className="rounded-lg border border-dashed border-input bg-card"
          title={copy.rules.emptyTitle}
          actions={<Button onClick={onCreate}>{copy.create}</Button>}
        >
          {copy.rules.emptyBody}
        </EmptyState>
      )}
      {watches.length ? (
        <WatchedCompanies rules={watches} names={names} serviceId={serviceId} />
      ) : null}
    </div>
  )
}
