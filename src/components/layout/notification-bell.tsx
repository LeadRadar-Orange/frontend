import { BellIcon, BellRingingIcon } from "@phosphor-icons/react"
import { useQueryClient } from "@tanstack/react-query"
import { formatDistanceToNowStrict } from "date-fns"
import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { cn } from "cn"

import { apiPaths, invalidateApi } from "@/api/cache"
import {
  useListNotifications,
  useMarkRead,
  useReadAll,
  useUnreadCount,
} from "@/api/generated/alerts/alerts"
import { trendIcons } from "@/components/common/trend-style"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useCurrentService, withService } from "@/hooks/use-current-service"

const SHOWN = 6

/**
 * The bell next to the theme switch: unread auto signals, the latest ones one click away. A click opens
 * the item in the inbox with the signal itself (quote, source, why it matters); the lead is one more click.
 */
export function NotificationBell({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { serviceId } = useCurrentService()
  const unread = useUnreadCount({ query: { refetchInterval: 60_000 } })
  const latest = useListNotifications(
    { limit: SHOWN },
    { query: { enabled: open, staleTime: 10_000 } }
  )
  const refresh = () => invalidateApi(queryClient, apiPaths.notifications)
  const markRead = useMarkRead({
    mutation: { onSuccess: () => void refresh() },
  })
  const readAll = useReadAll({ mutation: { onSuccess: () => void refresh() } })
  const count = unread.data?.count ?? 0
  const Glyph = count ? BellRingingIcon : BellIcon

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={count ? `Auto signals, ${count} unread` : "Auto signals"}
        className={cn(
          "relative inline-flex size-8 items-center justify-center rounded-md text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          className
        )}
      >
        <Glyph className="size-[18px]" weight="bold" aria-hidden="true" />
        {count ? (
          <span className="absolute -top-1 -right-1 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 font-bold text-black">
            {count > 99 ? "99+" : count}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[380px] p-0">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <span className="text-sm font-bold">Auto signals</span>
          <Button
            variant="ghost"
            size="xs"
            disabled={!count || readAll.isPending}
            onClick={() => readAll.mutate()}
          >
            Mark all as read
          </Button>
        </div>
        {latest.data?.length ? (
          <ul className="m-0 flex max-h-[420px] list-none flex-col overflow-y-auto p-0">
            {latest.data.map((row) => {
              const Icon = row.trend_kind
                ? trendIcons[row.trend_kind]
                : BellRingingIcon
              return (
                <li
                  key={row.id}
                  className="border-b border-subtle last:border-b-0"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!row.read_at)
                        markRead.mutate({ notificationId: row.id })
                      setOpen(false)
                      void navigate(
                        withService(`/auto-signals?open=${row.id}`, serviceId)
                      )
                    }}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-muted"
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md",
                        row.read_at
                          ? "bg-muted text-muted-foreground"
                          : "bg-primary text-black"
                      )}
                    >
                      <Icon size={14} weight="bold" aria-hidden="true" />
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span
                        className={cn(
                          "line-clamp-2 text-[13px] leading-snug",
                          !row.read_at && "font-semibold"
                        )}
                      >
                        {row.title}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNowStrict(new Date(row.created_at), {
                          addSuffix: true,
                        })}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="m-0 px-4 py-6 text-center text-[13px] text-muted-foreground">
            {latest.isPending
              ? "Loading…"
              : "Nothing yet. Auto signals you set up show up here."}
          </p>
        )}
        <div className="border-t border-border px-4 py-2.5">
          <Link
            to={withService("/auto-signals", serviceId)}
            onClick={() => setOpen(false)}
            className="text-[13px] font-semibold text-foreground underline underline-offset-4 hover:text-link-hover"
          >
            Open auto signals
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  )
}
