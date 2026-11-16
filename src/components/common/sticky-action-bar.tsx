import type { ReactNode } from "react"
import { cn } from "cn"

/**
 * The one obvious place for a page's main action: a full-width bar pinned to the bottom of the window,
 * visible at any scroll position. `note` explains what will happen in one line.
 */
export function StickyActionBar({
  note,
  children,
  className,
}: {
  note?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div
      role="region"
      aria-label="Actions"
      className={cn(
        "sticky bottom-0 z-20 mt-auto flex flex-wrap items-center gap-3 border-t border-border bg-card/95 px-8 py-3 backdrop-blur",
        className
      )}
    >
      {note ? (
        <span className="min-w-0 flex-1 text-[13px] text-muted-foreground">
          {note}
        </span>
      ) : (
        <span className="flex-1" />
      )}
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}
