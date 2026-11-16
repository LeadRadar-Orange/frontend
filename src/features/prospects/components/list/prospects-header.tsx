import { cn } from "cn"

import type { ListLeadsParams } from "@/api/generated/model"
import { leadsExportUrl } from "@/api/leads-export"
import { PageHeader } from "@/components/common/page-header"
import { Button, buttonVariants } from "@/components/ui/button"
import { prospectsCopy } from "@/features/prospects/copy"

function ExportCsvButton({
  params,
  disabled,
}: {
  params: Omit<ListLeadsParams, "page" | "page_size">
  disabled: boolean
}) {
  if (disabled) {
    return (
      <Button variant="outline" className="border-border" disabled>
        {prospectsCopy.exportCsv}
      </Button>
    )
  }
  // The export answers with a CSV attachment, so it is a plain same-origin download link.
  return (
    <a
      href={leadsExportUrl(params)}
      download
      className={cn(buttonVariants({ variant: "outline" }), "border-border")}
    >
      {prospectsCopy.exportCsv}
    </a>
  )
}

/** "Leads · Companies ranked for <service>": the title says what the list is; the only header action is the export. */
export function ProspectsHeader({
  serviceName,
  exportParams,
  canExport,
}: {
  serviceName: string
  exportParams: Omit<ListLeadsParams, "page" | "page_size">
  canExport: boolean
}) {
  return (
    <PageHeader
      title={prospectsCopy.title}
      subtitle={serviceName ? prospectsCopy.subtitle(serviceName) : undefined}
      actions={<ExportCsvButton params={exportParams} disabled={!canExport} />}
    />
  )
}
