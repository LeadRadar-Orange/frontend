import { PlusIcon } from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router"

import {
  useListAlertRules,
  useListNotifications,
} from "@/api/generated/alerts/alerts"
import type { AlertRuleOut } from "@/api/generated/model"
import { PageHeader } from "@/components/common/page-header"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useCurrentService } from "@/hooks/use-current-service"
import { readSearch } from "@/lib/lead-search"

import { Inbox, type InboxFilter } from "./components/inbox"
import { RuleEditor } from "./components/rule-editor"
import { RuleList } from "./components/rule-list"
import { copy } from "./copy"
import { useRuleNames } from "./hooks/use-rule-names"
import {
  emptyForm,
  formFromRule,
  formFromSearch,
  isWatchRule,
  watchedCompanyIds,
  type RuleForm,
} from "./lib/rule-form"

type Tab = "inbox" | "rules"
type EditorState = { initial: RuleForm; rule?: AlertRuleOut } | null

// Search parameters that `?create=1` may carry from the Leads list; dropped once the editor opens.
const SEARCH_KEYS = [
  "create",
  "trend",
  "temp",
  "country",
  "industry",
  "tier",
  "new",
  "watched",
  "q",
  "emin",
  "emax",
]

/**
 * `/auto-signals`: what the auto signals sent (inbox) and the auto signals themselves. `?open=<id>`
 * opens one inbox item in place (the bell links there).
 */
export function AutoSignalsPage() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get("tab") === "rules" ? "rules" : "inbox"
  const filter: InboxFilter = params.get("show") === "unread" ? "unread" : "all"
  const openId = params.get("open")
  const { serviceId } = useCurrentService()
  const rules = useListAlertRules({ query: { staleTime: 30_000 } })
  const notifications = useListNotifications(
    { limit: 200 },
    { query: { refetchInterval: 60_000 } }
  )
  const names = useRuleNames(rules.data)
  // "Get auto signals for this search" (Leads), "Auto signals for companies like this" (ICP) and "Set up auto
  // signals" (Home) land here with `?create=1`: the editor opens pre-filled, then the URL is cleaned up.
  const [editor, setEditor] = useState<EditorState>(() =>
    params.get("create") === "1"
      ? {
          initial: formFromSearch(readSearch(params), serviceId ?? null),
        }
      : null
  )
  const creating = params.get("create") === "1"
  useEffect(() => {
    if (!creating) return
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const key of SEARCH_KEYS) next.delete(key)
        next.set("tab", "rules")
        return next
      },
      { replace: true }
    )
  }, [creating, setParams])

  const setParam = (key: string, value: string | null) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true }
    )

  const ruleById = useMemo(
    () => new Map((rules.data ?? []).map((rule) => [rule.id, rule])),
    [rules.data]
  )
  const watchedIds = useMemo(
    () => watchedCompanyIds(rules.data ?? []),
    [rules.data]
  )
  const unread = notifications.data?.filter((row) => !row.read_at).length ?? 0
  const customRules = rules.data?.filter((rule) => !isWatchRule(rule)).length

  const openNew = () => setEditor({ initial: emptyForm(serviceId ?? null) })

  return (
    <>
      <PageHeader
        title={copy.title}
        subtitle={copy.subtitle}
        className="sticky top-0 z-10"
        actions={
          <Button onClick={openNew}>
            <PlusIcon weight="bold" aria-hidden="true" />
            {copy.create}
          </Button>
        }
      />
      <div className="flex max-w-[1000px] flex-col gap-4 px-8 py-6">
        <Tabs
          value={tab}
          onValueChange={(value) =>
            setParam("tab", value === "rules" ? "rules" : null)
          }
        >
          <TabsList aria-label={copy.tabs.label}>
            <TabsTrigger value="inbox">
              {copy.tabs.inbox}
              {unread ? (
                <span className="rounded bg-primary px-1.5 text-2xs font-bold text-black">
                  {unread}
                </span>
              ) : null}
            </TabsTrigger>
            <TabsTrigger value="rules">
              {copy.tabs.rules}
              {customRules ? (
                <span className="text-xs text-muted-foreground">
                  {customRules}
                </span>
              ) : null}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {tab === "inbox" ? (
          <Inbox
            rows={notifications.data}
            error={notifications.error}
            onRetry={() => void notifications.refetch()}
            filter={filter}
            onFilterChange={(next) =>
              setParam("show", next === "unread" ? "unread" : null)
            }
            rules={ruleById}
            serviceName={names.service}
            onCreate={openNew}
            openId={openId}
          />
        ) : (
          <RuleList
            rules={rules.data}
            error={rules.error}
            onRetry={() => void rules.refetch()}
            names={names}
            watchedIds={watchedIds}
            serviceId={serviceId}
            onEdit={(rule) =>
              setEditor({ initial: formFromRule(rule, watchedIds), rule })
            }
            onCreate={openNew}
          />
        )}
      </div>
      <RuleEditor
        open={editor !== null}
        onOpenChange={(open) => !open && setEditor(null)}
        initial={editor?.initial ?? emptyForm(serviceId ?? null)}
        rule={editor?.rule}
        watchedIds={watchedIds}
        companyName={names.company}
      />
    </>
  )
}
