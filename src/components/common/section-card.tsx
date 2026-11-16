import type { ReactNode } from "react"
import { cn } from "cn"

/** A white block with a title and one sentence saying what it is and why it matters. */
export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className,
  id,
  as: Tag = "section",
}: {
  title: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  children?: ReactNode
  className?: string
  id?: string
  as?: "section" | "div"
}) {
  return (
    <Tag
      id={id}
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-5",
        className
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="m-0 text-base font-bold">{title}</h2>
          {subtitle ? (
            <p className="m-0 text-[13px] leading-snug text-muted-foreground">
              {subtitle}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </header>
      {children}
    </Tag>
  )
}
