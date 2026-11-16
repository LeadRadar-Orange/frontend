import type { ServiceOut } from "@/api/generated/model"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { copy } from "@/features/accounts/copy"
import { DiscoveryWorkspace } from "@/features/accounts/discovery/components/discovery-workspace"

/** "Find new companies" as a right-side sheet on the Companies page (`?find=1`). */
export function FindCompaniesSheet({
  open,
  onOpenChange,
  serviceId,
  services,
  onStarted,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  serviceId: string | undefined
  services: ServiceOut[]
  onStarted: (runId: string) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[880px] max-w-[calc(100vw-48px)]">
        <SheetHeader className="h-auto min-h-[72px] py-4 pr-20">
          <SheetTitle>{copy.find.title}</SheetTitle>
          <SheetDescription>{copy.find.description}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {open && serviceId ? (
            <DiscoveryWorkspace
              key={serviceId}
              serviceId={serviceId}
              services={services}
              onStarted={onStarted}
            />
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}
