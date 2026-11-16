import { SparkleIcon } from "@phosphor-icons/react"
import { cn } from "cn"

const HOOK_TITLE = "Hook"

/**
 * The lead's Hook: one or two AI sentences on why this company and why this score, built only from the
 * evidence we found (backend ТЗ B3). Short enough to paste into an e-mail.
 */
export function HookNote({
  text,
  hint,
  className,
}: {
  text: string
  /** A line under the Hook, e.g. what it is built from. */
  hint?: string
  className?: string
}) {
  return (
    <div
      data-testid="hook"
      className={cn(
        "flex flex-col gap-1 rounded-md border-l-2 border-primary bg-primary-surface-subtle px-3.5 py-2.5",
        className
      )}
    >
      <span className="flex items-center gap-1 text-2xs font-bold tracking-[0.06em] text-muted-foreground uppercase">
        <SparkleIcon size={12} weight="fill" aria-hidden="true" />
        {HOOK_TITLE}
      </span>
      <p className="m-0 text-sm leading-snug text-foreground">{text}</p>
      {hint ? (
        <span className="text-xs text-muted-foreground">{hint}</span>
      ) : null}
    </div>
  )
}
