import {
  ArrowRightIcon,
  BellRingingIcon,
  CaretDownIcon,
  CheckIcon,
  EnvelopeSimpleIcon,
} from "@phosphor-icons/react"
import { useQueryClient } from "@tanstack/react-query"
import { formatDistanceToNowStrict } from "date-fns"
import { useEffect, useId, useState } from "react"
import { Link } from "react-router"
import { toast } from "sonner"
import { cn } from "cn"

import { apiPaths, invalidateApi } from "@/api/cache"
import type { NotificationRow } from "@/api/extra"
import { useMarkRead, useReadAll } from "@/api/generated/alerts/alerts"
import type { AlertRuleOut, SignalVerdict } from "@/api/generated/model"
import { FeedbackButtons } from "@/components/common/feedback-buttons"
import { HookNote } from "@/components/common/hook-note"
import { ReasonList } from "@/components/common/reasons"
import { EmptyState, ErrorState } from "@/components/common/states"
import { TemperatureBadge } from "@/components/common/trends"
import { trendIcons } from "@/components/common/trend-style"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { withService } from "@/hooks/use-current-service"
import { formatDate, score } from "@/lib/format"
import { tierLabels, trendLabels } from "@/lib/labels"

import { copy } from "../copy"
import { useNotificationFeedback } from "../hooks/use-notification-feedback"
import {
  notificationDetail,
  type NotificationDetail,
} from "../lib/notification-detail"

export type InboxFilter = "all" | "unread"

/** The DOM id of an inbox item: `/auto-signals?open=<id>` scrolls to it. */
const notificationAnchor = (id: string) => `notification-${id}`

function Quote({ quote }: { quote: NonNullable<NotificationDetail["quote"]> }) {
  const meta = [
    quote.source ? copy.inbox.source(quote.source) : null,
    quote.date ? formatDate(quote.date) : null,
  ].filter(Boolean)
  return (
    <blockquote className="m-0 flex flex-col gap-1 border-l-2 border-border pl-3">
      <p className="m-0 text-sm leading-snug text-foreground italic">
        “{quote.text}”
      </p>
      {meta.length || quote.url ? (
        <footer className="text-xs text-muted-foreground">
          {meta.join(" · ")}
          {meta.length && quote.url ? " · " : null}
          {quote.url ? (
            <a
              href={quote.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline hover:text-link-hover"
            >
              {copy.inbox.openSource}
            </a>
          ) : null}
        </footer>
      ) : null}
    </blockquote>
  )
}

/** The opened item: what happened, the quote and its source, why it matters, and the vote. */
function Detail({
  id,
  detail,
  kind,
  feedback,
}: {
  id: string
  detail: NotificationDetail
  kind: string
  feedback: {
    value: SignalVerdict | null
    onChange: (verdict: SignalVerdict | null) => void
    pending: boolean
    gone: boolean
  } | null
}) {
  const change = detail.tierChange
  return (
    <div
      id={id}
      className="mt-2 flex flex-col gap-3 border-t border-subtle pt-3 text-[13px] leading-snug"
    >
      {kind === "signal" && detail.gist ? (
        <p className="m-0 text-sm text-foreground">{detail.gist}</p>
      ) : null}
      {change ? (
        <p className="m-0 font-semibold text-foreground">
          {change.from
            ? copy.inbox.tierChange(
                tierLabels[change.from],
                tierLabels[change.to],
                score(change.priority)
              )
            : copy.inbox.tierNew(tierLabels[change.to], score(change.priority))}
        </p>
      ) : null}
      {detail.hook ? <HookNote text={detail.hook} /> : null}
      {detail.quote ? <Quote quote={detail.quote} /> : null}
      {detail.whyItMatters ? (
        <p className="m-0 text-text-secondary">
          <span className="font-semibold text-foreground">
            {copy.inbox.whyItMatters}:
          </span>{" "}
          {detail.whyItMatters}
        </p>
      ) : null}
      {detail.whyNow.length ? (
        <div className="flex flex-col gap-1.5">
          <span className="font-semibold text-foreground">
            {copy.inbox.whyNow}
          </span>
          <ReasonList reasons={detail.whyNow} max={3} />
        </div>
      ) : detail.whyNowText ? (
        <p className="m-0 text-text-secondary">
          <span className="font-semibold text-foreground">
            {copy.inbox.whyNow}:
          </span>{" "}
          {detail.whyNowText}
        </p>
      ) : null}
      {detail.lines.map((line) => (
        <p key={line} className="m-0 text-text-secondary">
          {line}
        </p>
      ))}
      {feedback ? (
        feedback.gone ? (
          <p className="m-0 text-xs text-muted-foreground">
            {copy.inbox.feedback.goneNote}
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs text-muted-foreground">
              {copy.inbox.feedback.question}
            </span>
            <FeedbackButtons
              value={feedback.value}
              onChange={feedback.onChange}
              pending={feedback.pending}
              className=""
            />
          </div>
        )
      ) : null}
    </div>
  )
}

function Item({
  row,
  rule,
  serviceName,
  open,
  onToggle,
  onRead,
  feedback,
}: {
  row: NotificationRow
  rule: AlertRuleOut | undefined
  serviceName: string | undefined
  open: boolean
  onToggle: () => void
  onRead: (id: string) => void
  feedback: ReturnType<typeof useNotificationFeedback>
}) {
  const panelId = useId()
  const unread = !row.read_at
  const Glyph = row.trend_kind ? trendIcons[row.trend_kind] : BellRingingIcon
  const detail = notificationDetail(row)
  const email = row.delivered.email
  const href = withService(
    `/companies/${row.company_id}`,
    row.service_id ?? undefined
  )
  const toggle = () => {
    if (!open && unread) onRead(row.id)
    onToggle()
  }
  const signalId = detail.signalId
  // A signal's title already ends with its summary ("Hiring at DHL: Hiring 6 engineers"): say it once.
  const gist =
    detail.gist && !row.title.includes(detail.gist) ? detail.gist : null

  return (
    <li
      id={notificationAnchor(row.id)}
      className={cn(
        "flex scroll-mt-24 items-start gap-3.5 rounded-lg border bg-card px-[18px] py-4",
        unread ? "border-foreground/30" : "border-border",
        open && "border-foreground/60"
      )}
    >
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-md",
          unread ? "bg-primary text-black" : "bg-muted text-muted-foreground"
        )}
      >
        <Glyph size={16} weight="bold" aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {unread ? (
            <span className="rounded bg-foreground px-1.5 text-2xs font-bold text-background">
              NEW
            </span>
          ) : null}
          {row.new_company ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <span
                    tabIndex={0}
                    className="rounded bg-primary px-1.5 text-2xs font-bold text-black"
                  />
                }
              >
                {copy.inbox.newCompany}
              </TooltipTrigger>
              <TooltipContent>{copy.inbox.newCompanyTip}</TooltipContent>
            </Tooltip>
          ) : null}
          <span className="font-semibold text-foreground">
            {row.trend_kind
              ? trendLabels[row.trend_kind]
              : row.kind === "tier"
                ? copy.inbox.kinds.tier
                : copy.inbox.kinds.signal}
          </span>
          {row.strength ? <TemperatureBadge strength={row.strength} /> : null}
          {serviceName ? <span>· {serviceName}</span> : null}
          <span>
            ·{" "}
            <time dateTime={row.created_at}>
              {formatDistanceToNowStrict(new Date(row.created_at), {
                addSuffix: true,
              })}
            </time>
          </span>
          {rule ? <span>· {copy.inbox.by(rule.name)}</span> : null}
          {email === "sent" || email === "queued" ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <span tabIndex={0} className="inline-flex items-center" />
                }
              >
                <EnvelopeSimpleIcon size={14} aria-label="E-mail" />
              </TooltipTrigger>
              <TooltipContent>
                {email === "sent"
                  ? copy.inbox.emailSent
                  : copy.inbox.emailQueued}
              </TooltipContent>
            </Tooltip>
          ) : null}
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={toggle}
          className={cn(
            "flex cursor-pointer items-start gap-1.5 bg-transparent p-0 text-left text-[15px] leading-[1.4] break-words text-foreground hover:text-link-hover focus-visible:rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            unread ? "font-semibold" : "font-normal"
          )}
        >
          <span className="min-w-0 flex-1">{row.title}</span>
          <CaretDownIcon
            size={14}
            weight="bold"
            aria-hidden="true"
            className={cn(
              "mt-1 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
          />
          <span className="sr-only">
            {open ? copy.inbox.hideSignal : copy.inbox.showSignal}
          </span>
        </button>
        {!open && gist ? (
          <p className="m-0 line-clamp-2 text-[13px] leading-snug text-text-secondary">
            {gist}
          </p>
        ) : null}
        {open ? (
          <Detail
            id={panelId}
            detail={{ ...detail, gist }}
            kind={row.kind}
            feedback={
              signalId
                ? {
                    value: detail.myFeedback,
                    onChange: (verdict) => void feedback.rate(row, verdict),
                    pending: feedback.pending.has(signalId),
                    gone: feedback.gone.has(signalId),
                  }
                : null
            }
          />
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {unread ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={copy.inbox.markRead}
                  onClick={() => onRead(row.id)}
                />
              }
            >
              <CheckIcon weight="bold" aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>{copy.inbox.markRead}</TooltipContent>
          </Tooltip>
        ) : null}
        <Link
          to={href}
          onClick={() => unread && onRead(row.id)}
          className="inline-flex h-[34px] items-center gap-1.5 rounded-sm border border-input bg-card px-3 text-[13px] text-foreground no-underline hover:bg-muted hover:text-foreground"
        >
          {copy.inbox.open}
          <ArrowRightIcon size={14} aria-hidden="true" />
        </Link>
      </div>
    </li>
  )
}

/**
 * Everything the user's auto signals sent, newest first. An item opens in place to show the signal
 * itself; opening marks it read. `openId` (`?open=<id>`, the bell) opens one item and scrolls to it.
 */
export function Inbox({
  rows,
  error,
  onRetry,
  filter,
  onFilterChange,
  rules,
  serviceName,
  onCreate,
  openId,
}: {
  rows: NotificationRow[] | undefined
  error: unknown
  onRetry: () => void
  filter: InboxFilter
  onFilterChange: (filter: InboxFilter) => void
  rules: Map<string, AlertRuleOut>
  serviceName: (id: string) => string | undefined
  onCreate: () => void
  openId?: string | null
}) {
  const queryClient = useQueryClient()
  const feedback = useNotificationFeedback()
  // Items the user clicked open or shut; the `?open=` item starts open, so a click on it shuts it.
  const [toggled, setToggled] = useState<ReadonlySet<string>>(() => new Set())
  const isOpen = (id: string) => toggled.has(id) !== (id === openId)
  const toggle = (id: string) =>
    setToggled((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const refresh = () => invalidateApi(queryClient, apiPaths.notifications)
  const markRead = useMarkRead({
    mutation: { onSuccess: () => void refresh() },
  })
  const readAll = useReadAll({
    mutation: {
      onSuccess: (result) => {
        toast.success(copy.inbox.markedAll(result.updated))
        void refresh()
      },
    },
  })
  // An item read by opening it stays in "Unread" until the user leaves the page.
  const shown = rows?.filter(
    (row) =>
      filter === "all" ||
      !row.read_at ||
      toggled.has(row.id) ||
      row.id === openId
  )
  const unread = rows?.filter((row) => !row.read_at).length ?? 0

  // `?open=<id>`: once the list is there, bring that item into view and mark it read.
  const target = openId ? rows?.find((row) => row.id === openId) : undefined
  const targetUnread = target ? !target.read_at : false
  useEffect(() => {
    if (!target) return
    document
      .getElementById(notificationAnchor(target.id))
      ?.scrollIntoView?.({ block: "start" })
    if (targetUnread) markRead.mutate({ notificationId: target.id })
    // Once per target: marking it read must not scroll the page back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.id])

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup
          aria-label={copy.inbox.filterLabel}
          value={[filter]}
          onValueChange={(next) => {
            const picked = next[0]
            if (picked === "all" || picked === "unread") onFilterChange(picked)
          }}
        >
          <ToggleGroupItem value="all">{copy.inbox.all}</ToggleGroupItem>
          <ToggleGroupItem value="unread">
            {copy.inbox.unread}
            {unread ? ` (${unread})` : ""}
          </ToggleGroupItem>
        </ToggleGroup>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          disabled={!unread || readAll.isPending}
          onClick={() => readAll.mutate()}
        >
          <CheckIcon weight="bold" aria-hidden="true" />
          {copy.inbox.markAll}
        </Button>
      </div>
      {!rows && error ? (
        <ErrorState
          className="rounded-lg border border-border bg-card"
          title={copy.inbox.loadError}
          error={error}
          onRetry={onRetry}
        />
      ) : !shown ? (
        <div className="flex flex-col gap-2.5" aria-hidden>
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-[92px] rounded-lg" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <EmptyState
          className="rounded-lg border border-border bg-card"
          title={
            filter === "unread" && rows?.length
              ? copy.inbox.emptyUnread
              : copy.inbox.emptyTitle
          }
          actions={
            filter === "unread" && rows?.length ? null : (
              <Button onClick={onCreate}>{copy.create}</Button>
            )
          }
        >
          {filter === "unread" && rows?.length ? null : copy.inbox.emptyBody}
        </EmptyState>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {shown.map((row) => (
            <Item
              key={row.id}
              row={row}
              rule={row.rule_id ? rules.get(row.rule_id) : undefined}
              serviceName={
                row.service_id ? serviceName(row.service_id) : undefined
              }
              open={isOpen(row.id)}
              onToggle={() => toggle(row.id)}
              onRead={(id) => markRead.mutate({ notificationId: id })}
              feedback={feedback}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
