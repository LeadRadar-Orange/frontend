import { BellRingingIcon, BellSimpleIcon } from "@phosphor-icons/react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { cn } from "cn"

import { invalidateApi } from "@/api/cache"
import {
  useUnwatchCompanyEndpoint,
  useWatchCompanyEndpoint,
} from "@/api/generated/alerts/alerts"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { watchPaths } from "@/hooks/use-auto-watch-notice"

/**
 * One click: "tell me about anything that happens at this company" (an auto signal scoped to it, in the
 * app and by e-mail). The same click again stops it.
 */
export function WatchButton({
  companyId,
  companyName,
  watched,
  variant = "button",
  className,
}: {
  companyId: string
  companyName: string
  watched: boolean
  /** "icon": the small bell in a list row. */
  variant?: "button" | "icon"
  className?: string
}) {
  const queryClient = useQueryClient()
  // Watching also switches the company's re-checks on (backend ТЗ B1): the company rows change too.
  const refresh = () => invalidateApi(queryClient, ...watchPaths)
  const watch = useWatchCompanyEndpoint({
    mutation: {
      onSuccess: () => {
        toast.success(`Watching ${companyName}`, {
          description:
            "You get an auto signal in the app and by e-mail when something happens.",
        })
        void refresh()
      },
    },
  })
  const unwatch = useUnwatchCompanyEndpoint({
    mutation: {
      onSuccess: () => {
        toast.success(`Stopped watching ${companyName}`)
        void refresh()
      },
    },
  })
  const busy = watch.isPending || unwatch.isPending
  const toggle = () =>
    watched
      ? unwatch.mutate({ id: companyId })
      : watch.mutate({ id: companyId })
  const Glyph = watched ? BellRingingIcon : BellSimpleIcon
  const label = watched
    ? `Stop watching ${companyName}`
    : `Watch ${companyName}`

  if (variant === "icon") {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              aria-pressed={watched}
              aria-label={label}
              disabled={busy}
              onClick={toggle}
              className={cn(
                "inline-flex size-7 shrink-0 items-center justify-center rounded-md outline-none hover:bg-subtle focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50",
                watched ? "text-link-hover" : "text-muted-foreground",
                className
              )}
            />
          }
        >
          <Glyph
            size={16}
            weight={watched ? "fill" : "regular"}
            aria-hidden="true"
          />
        </TooltipTrigger>
        <TooltipContent>
          {watched
            ? "You get auto signals about this company. Click to stop."
            : "Watch: get an auto signal when anything happens here."}
        </TooltipContent>
      </Tooltip>
    )
  }

  return (
    <Button
      variant="outline"
      aria-pressed={watched}
      disabled={busy}
      onClick={toggle}
      className={cn(watched && "border-foreground", className)}
    >
      <Glyph
        weight={watched ? "fill" : "regular"}
        aria-hidden="true"
        className={watched ? "text-link-hover" : undefined}
      />
      {watched ? "Watching" : "Watch"}
    </Button>
  )
}
