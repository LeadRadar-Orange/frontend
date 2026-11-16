import { Accordion } from "@base-ui/react/accordion"
import {
  ArrowsClockwiseIcon,
  ArrowUpIcon,
  CaretDownIcon,
  ChatCircleTextIcon,
  CloudArrowUpIcon,
  LightningIcon,
  MinusIcon,
  SlidersHorizontalIcon,
  type Icon,
} from "@phosphor-icons/react"
import type { ReactNode } from "react"
import { Link } from "react-router"
import { cn } from "cn"

import { SectionCard } from "@/components/common/section-card"
import { EmptyState, ErrorState } from "@/components/common/states"
import { Skeleton } from "@/components/ui/skeleton"
import { withService } from "@/hooks/use-current-service"
import { useLabels } from "@/hooks/use-labels"
import { score } from "@/lib/format"
import { temperatureLabels, tierChipLabels, tierLabels } from "@/lib/labels"

import { dashboardCopy, plural, verdictText } from "../copy"
import { groupByDay, type FeedDay, type FeedEntry } from "../lib/feed"
import { formatWhen } from "../lib/format"

const { feed: copy } = dashboardCopy

type Line = {
  icon: Icon
  tone: "primary" | "positive" | "negative" | "neutral"
  text: ReactNode
  href: string | null
  linkLabel?: string
}

const tones = {
  primary: "bg-primary text-black",
  positive: "bg-positive-surface text-positive-strong",
  negative: "bg-negative-surface text-negative-strong",
  neutral: "bg-subtle text-foreground",
}

type PanelKey =
  "signal" | "tier-up" | "tier-flat" | "run" | "crm" | "feedback" | "config"

const panelOrder: PanelKey[] = [
  "signal",
  "tier-up",
  "tier-flat",
  "run",
  "crm",
  "feedback",
  "config",
]

const panelMeta: Record<
  PanelKey,
  { label: string; icon: Icon; tone: Line["tone"] }
> = {
  signal: { label: copy.panels.signal, icon: LightningIcon, tone: "primary" },
  "tier-up": { label: copy.panels.tierUp, icon: ArrowUpIcon, tone: "primary" },
  "tier-flat": {
    label: copy.panels.tierFlat,
    icon: MinusIcon,
    tone: "neutral",
  },
  run: {
    label: copy.panels.run,
    icon: ArrowsClockwiseIcon,
    tone: "neutral",
  },
  crm: { label: copy.panels.crm, icon: CloudArrowUpIcon, tone: "neutral" },
  feedback: {
    label: copy.panels.feedback,
    icon: ChatCircleTextIcon,
    tone: "neutral",
  },
  config: {
    label: copy.panels.config,
    icon: SlidersHorizontalIcon,
    tone: "neutral",
  },
}

function tierMovedUp(entry: Extract<FeedEntry, { type: "tier" }>) {
  const { disqualified, tier_after: after } = entry.event.payload
  return !disqualified && (after === "hot" || after === "warm")
}

function panelKey(entry: FeedEntry): PanelKey {
  if (entry.type === "tier") return tierMovedUp(entry) ? "tier-up" : "tier-flat"
  return entry.type
}

function panelsFrom(days: FeedDay[], now: number) {
  const buckets = new Map<PanelKey, FeedEntry[]>()
  for (const day of days) {
    for (const entry of day.entries) {
      const key = panelKey(entry)
      const bucket = buckets.get(key)
      if (bucket) bucket.push(entry)
      else buckets.set(key, [entry])
    }
  }
  return panelOrder.flatMap((key) => {
    const entries = buckets.get(key)
    if (!entries?.length) return []
    return [{ key, count: entries.length, days: groupByDay(entries, now) }]
  })
}

function Company({ name, to }: { name: string; to: string }) {
  return (
    <Link
      to={to}
      className="font-semibold text-foreground no-underline hover:text-link-hover"
    >
      {name}
    </Link>
  )
}

function useLine(meId: string | undefined, serviceId: string | undefined) {
  const label = useLabels()
  const company = (id: string, service: string) =>
    withService(`/companies/${id}`, service || serviceId)

  return (entry: FeedEntry): Line => {
    switch (entry.type) {
      case "signal": {
        const p = entry.event.payload
        const positive = p.polarity === "positive"
        const href = company(p.company_id, p.service_id)
        return {
          icon: LightningIcon,
          tone: positive ? "positive" : "negative",
          href,
          text: (
            <>
              <Company name={p.company_name} to={href} />: {p.summary}{" "}
              <span className="text-muted-foreground">
                ({label("categories", p.category)},{" "}
                {temperatureLabels[p.strength].toLowerCase()} signal)
              </span>
            </>
          ),
        }
      }
      case "tier": {
        const p = entry.event.payload
        const href = company(p.company_id, p.service_id)
        const after = tierChipLabels[p.tier_after]
        const up = tierMovedUp(entry)
        return {
          icon: up ? ArrowUpIcon : MinusIcon,
          tone: up ? "primary" : "neutral",
          href,
          text: (
            <>
              <Company name={p.company_name} to={href} /> is now{" "}
              <strong>{after}</strong> (priority {score(p.priority)})
              {p.tier_before ? `, was ${tierLabels[p.tier_before]}` : ""}.
            </>
          ),
        }
      }
      case "run": {
        const { run_id: runId, progress, status } = entry.event.payload
        const total = progress.total
        return {
          icon: ArrowsClockwiseIcon,
          tone: status === "failed" ? "negative" : "neutral",
          href: withService(`/leads?run=${runId}`, serviceId),
          text: (
            <>
              Analysis of {total} {plural(total, "company", "companies")}{" "}
              {status === "succeeded"
                ? "finished"
                : status === "failed"
                  ? "failed"
                  : status === "cancelled"
                    ? "was cancelled"
                    : "finished with pauses"}
              : {progress.done} done
              {progress.failed ? `, ${progress.failed} failed` : ""}
              {progress.paused ? `, ${progress.paused} paused` : ""}.
            </>
          ),
        }
      }
      case "crm": {
        const p = entry.event.payload
        const href = company(p.company_id, p.service_id)
        return {
          icon: CloudArrowUpIcon,
          tone: "neutral",
          href,
          text: (
            <>
              <Company name={p.company_name} to={href} /> was{" "}
              {p.created ? "created in" : "updated in"} HubSpot (
              {tierLabels[p.tier]}).
            </>
          ),
        }
      }
      case "feedback": {
        const p = entry.event.payload
        const who = p.user_id === meId ? "You" : "A teammate"
        const what =
          p.target_type === "lead"
            ? `${entry.count} ${plural(entry.count, "lead", "leads")}`
            : `${entry.count} ${plural(entry.count, "signal", "signals")}`
        return {
          icon: ChatCircleTextIcon,
          tone: "neutral",
          href: withService("/quality", p.service_id),
          text: (
            <>
              {who} marked {what} as {verdictText[p.verdict]}.
            </>
          ),
        }
      }
      case "config": {
        const p = entry.event.payload
        const who = p.user_name ?? "Someone"
        const role = p.user_role ? ` (${p.user_role})` : ""
        const verb =
          p.action === "create"
            ? "created"
            : p.action === "delete"
              ? "turned off"
              : p.action === "revert"
                ? "reverted"
                : "changed"
        const subject =
          p.entity === "question"
            ? p.label
              ? `“${p.label}”`
              : "a question"
            : "ICP"
        const fields = p.changed_fields.length
          ? `: ${p.changed_fields.join(", ")}`
          : ""
        const tiers = p.impact?.tier_changes
          ? ` · ${p.impact.tier_changes} ${plural(p.impact.tier_changes, "lead", "leads")} changed tier`
          : ""
        const section = p.entity === "question" ? "questions" : "icp"
        return {
          icon: SlidersHorizontalIcon,
          tone: "neutral",
          linkLabel: "History",
          href: `${withService(`/settings/${p.service_id}/${section}`, p.service_id || serviceId)}#history`,
          text: (
            <>
              {who}
              {role} {verb} {subject}
              {fields}
              {tiers}.
            </>
          ),
        }
      }
    }
  }
}

function EntryList({
  days,
  line,
  now,
}: {
  days: FeedDay[]
  line: (entry: FeedEntry) => Line
  now: number
}) {
  return days.map((day) => (
    <section key={day.key} className="flex flex-col gap-1.5">
      <p className="m-0 text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase">
        {day.label}
      </p>
      <ul className="m-0 flex list-none flex-col p-0">
        {day.entries.map((entry) => {
          const { icon: Glyph, tone, text, href, linkLabel } = line(entry)
          return (
            <li
              key={entry.id}
              className="flex items-start gap-3 border-b border-subtle py-2.5 last:border-b-0"
            >
              <span
                className={cn(
                  "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md",
                  tones[tone]
                )}
              >
                <Glyph size={13} weight="bold" aria-hidden="true" />
              </span>
              <p className="m-0 min-w-0 flex-1 text-sm leading-[1.45] break-words">
                {text}
              </p>
              <time
                dateTime={entry.createdAt}
                className="shrink-0 font-mono text-xs text-muted-foreground"
              >
                {formatWhen(entry.createdAt, now)}
              </time>
              {href ? (
                <Link
                  to={href}
                  className="shrink-0 text-[13px] text-foreground underline"
                >
                  {linkLabel ?? copy.open}
                </Link>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  ))
}

/** The activity feed as panels, one per icon, opened on click. */
export function WhatHappened({
  days,
  error,
  onRetry,
  now,
  meId,
  serviceId,
}: {
  /** undefined while the first load is pending. */
  days: FeedDay[] | undefined
  error: unknown
  onRetry: () => void
  now: number
  meId: string | undefined
  serviceId: string | undefined
}) {
  const line = useLine(meId, serviceId)
  return (
    <SectionCard title={copy.title} subtitle={copy.subtitle}>
      {!days && error ? (
        <ErrorState title={copy.empty} error={error} onRetry={onRetry} />
      ) : !days ? (
        <div className="flex flex-col gap-2" aria-hidden>
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-9" />
          ))}
        </div>
      ) : days.length === 0 ? (
        <EmptyState title={copy.empty} />
      ) : (
        <Accordion.Root className="flex flex-col">
          {panelsFrom(days, now).map((panel) => {
            const meta = panelMeta[panel.key]
            const Glyph = meta.icon
            return (
              <Accordion.Item
                key={panel.key}
                value={panel.key}
                className="border-b border-subtle last:border-b-0"
              >
                <Accordion.Header className="m-0 font-semibold">
                  <Accordion.Trigger className="flex w-full items-center gap-4 py-4 text-left text-base text-foreground data-panel-open:[&_.caret]:rotate-180">
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-md",
                        tones[meta.tone]
                      )}
                    >
                      <Glyph size={18} weight="bold" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">{meta.label}</span>
                    <span className="font-mono text-sm font-normal text-muted-foreground">
                      {panel.count}
                    </span>
                    <CaretDownIcon
                      className="caret size-4 shrink-0 text-muted-foreground transition-transform duration-300 ease-out motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Panel className="h-[var(--accordion-panel-height)] overflow-hidden transition-[height,opacity] duration-300 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-none">
                  <div className="flex flex-col gap-3 pt-1 pb-4 pl-13">
                    <EntryList days={panel.days} line={line} now={now} />
                  </div>
                </Accordion.Panel>
              </Accordion.Item>
            )
          })}
        </Accordion.Root>
      )}
    </SectionCard>
  )
}
