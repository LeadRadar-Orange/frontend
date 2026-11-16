import { CircleNotchIcon, PenNibIcon } from "@phosphor-icons/react"
import { Link } from "react-router"

import type { StageName } from "@/api/run-events"
import { StickyActionBar } from "@/components/common/sticky-action-bar"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { withService } from "@/hooks/use-current-service"

import { HubspotButton } from "./hubspot-button"

export type Analysis = {
  busy: boolean
  label: string
  start: () => void
  /** The pipeline stage in progress (null: queued or finished), its 1-based number and the share done. */
  stage?: StageName | null
  step?: number
  percent?: number
  message?: string
}

function DraftOutreach({ href, enabled }: { href: string; enabled: boolean }) {
  if (enabled) {
    return (
      <Button nativeButton={false} render={<Link to={href} />}>
        <PenNibIcon weight="bold" aria-hidden="true" />
        Draft outreach
      </Button>
    )
  }
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span tabIndex={0} className="inline-flex rounded-md" />}
      >
        <Button disabled>
          <PenNibIcon weight="bold" aria-hidden="true" />
          Draft outreach
        </Button>
      </TooltipTrigger>
      <TooltipContent>Analyze the company first</TooltipContent>
    </Tooltip>
  )
}

/** The page's actions, pinned to the bottom: Re-analyze · Send to HubSpot (when enabled) · Draft outreach. */
export function CompanyActionsBar({
  companyId,
  companyName,
  serviceId,
  scored,
  syncedAt,
  analysis,
}: {
  companyId: string
  companyName: string
  serviceId: string | undefined
  scored: boolean
  syncedAt: string | null
  analysis: Analysis
}) {
  return (
    <StickyActionBar
      note={
        scored
          ? "Re-analyze reads fresh news and job ads. Draft outreach writes a first e-mail from the evidence."
          : "Analyze the company first: we read its news, job ads and website and rank it."
      }
    >
      <Button
        variant="outline"
        onClick={analysis.start}
        disabled={analysis.busy}
        aria-live="polite"
      >
        {analysis.busy ? (
          <CircleNotchIcon className="size-4 animate-spin" aria-hidden="true" />
        ) : null}
        {analysis.label}
      </Button>
      <HubspotButton
        companyId={companyId}
        companyName={companyName}
        serviceId={serviceId}
        scored={scored}
        syncedAt={syncedAt}
      />
      <DraftOutreach
        enabled={scored}
        href={withService(`/companies/${companyId}/outreach`, serviceId)}
      />
    </StickyActionBar>
  )
}
