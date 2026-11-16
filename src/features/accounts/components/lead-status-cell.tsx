import { isCompanyAnalyzing, type CompanyRow } from "@/api/extra"
import { TierBadge } from "@/components/common/tier"
import { Spinner } from "@/components/ui/spinner"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { score } from "@/lib/format"
import { copy, STALE_DAYS } from "@/features/accounts/copy"

function Hint({ label, tip }: { label: string; tip: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            tabIndex={0}
            className="text-[13px] text-muted-foreground underline decoration-dotted underline-offset-4"
          />
        }
      >
        {label}
      </TooltipTrigger>
      <TooltipContent>{tip}</TooltipContent>
    </Tooltip>
  )
}

/** Hot / Warm / Cold with the priority, "Not a lead yet", "Stale · re-analyze", or a spinner while a run works. */
export function LeadStatusCell({ company }: { company: CompanyRow }) {
  const running = isCompanyAnalyzing(company)
  if (running && company.lead_state !== "lead") {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-text-secondary"
      >
        <Spinner className="size-3.5" />
        {copy.analyzing}
      </span>
    )
  }
  if (company.lead_state === "stale") {
    return (
      <span className="flex flex-col gap-0.5">
        <Hint label={copy.stale} tip={copy.staleTip(STALE_DAYS)} />
        {company.current_tier ? (
          <span className="flex items-center gap-1.5">
            <TierBadge tier={company.current_tier} size="sm" />
            {company.current_priority != null ? (
              <span className="font-mono text-xs text-muted-foreground">
                {score(company.current_priority)}
              </span>
            ) : null}
          </span>
        ) : null}
      </span>
    )
  }
  if (company.lead_state === "lead" && company.current_tier) {
    return (
      <span className="flex items-center gap-1.5">
        <TierBadge tier={company.current_tier} />
        {company.current_priority != null ? (
          <span className="font-mono text-[13px] font-semibold">
            {score(company.current_priority)}
          </span>
        ) : null}
        {running ? <Spinner className="size-3.5" /> : null}
      </span>
    )
  }
  return <Hint label={copy.notALead} tip={copy.notALeadTip} />
}
