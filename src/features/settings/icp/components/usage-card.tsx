import { BellRingingIcon, CompassIcon } from "@phosphor-icons/react"
import { Link } from "react-router"

import type { ICPProfileOut } from "@/api/generated/model"
import { buttonVariants } from "@/components/ui/button"
import { withService } from "@/hooks/use-current-service"
import { copy } from "@/features/settings/icp/copy"

/** The auto signal editor, pre-filled with the saved profile's markets, industries and size. */
function autoSignalHref(serviceId: string, profile: ICPProfileOut | null) {
  const params = new URLSearchParams({
    create: "1",
    service: serviceId,
    tab: "rules",
  })
  if (profile?.countries.length)
    params.set("country", profile.countries.join(","))
  if (profile?.industries_any.length)
    params.set("industry", profile.industries_any.join(","))
  if (profile?.employees_min != null)
    params.set("emin", String(profile.employees_min))
  if (profile?.employees_max != null)
    params.set("emax", String(profile.employees_max))
  return `/auto-signals?${params.toString()}`
}

/** One profile, three uses: company search, ranking and auto signals; the first and last are a click away. */
export function UsageCard({
  serviceId,
  profile,
}: {
  serviceId: string
  profile: ICPProfileOut | null
}) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5">
      <h2 className="m-0 text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase">
        {copy.usage.title}
      </h2>
      <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
        {copy.usage.items.map((item, index) => (
          <li
            key={item.title}
            className="flex gap-2.5 text-[13px] leading-snug"
          >
            <span
              aria-hidden="true"
              className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-2xs font-bold text-black"
            >
              {index + 1}
            </span>
            <span>
              <strong>{item.title}.</strong> {item.body}
            </span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Link
          to={withService("/companies/discover", serviceId)}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <CompassIcon aria-hidden="true" />
          {copy.findSimilar}
        </Link>
        <Link
          to={autoSignalHref(serviceId, profile)}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <BellRingingIcon aria-hidden="true" />
          {copy.usage.autoSignal}
        </Link>
      </div>
    </section>
  )
}
