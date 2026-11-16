import {
  BellRingingIcon,
  BuildingOfficeIcon,
  ListNumbersIcon,
  PlayIcon,
  type Icon,
} from "@phosphor-icons/react"
import { format } from "date-fns"
import { useState } from "react"
import { Link } from "react-router"

import type { UserOut } from "@/api/generated/model"
import { SERVICE_SWITCHER_ID } from "@/components/layout/app-sidebar"
import { PageHeader } from "@/components/common/page-header"
import { ErrorState } from "@/components/common/states"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useCurrentService, withService } from "@/hooks/use-current-service"
import { useMe } from "@/hooks/use-session"

import { homeCopy } from "./copy"

const stepIcons: Icon[] = [
  BuildingOfficeIcon,
  PlayIcon,
  ListNumbersIcon,
  BellRingingIcon,
]

export function HomePage() {
  const { data: me } = useMe()
  return me ? <Home me={me} /> : null
}

/** The start page: how LeadRadar works in four steps, and which service the app is showing. */
function Home({ me }: { me: UserOut }) {
  const [now] = useState(() => new Date())
  const { serviceId, service, isLoading, error, refetch } = useCurrentService()
  const firstName = me.full_name?.trim().split(/\s+/)[0] ?? null

  const focusSwitcher = () => {
    const trigger = document.getElementById(SERVICE_SWITCHER_ID)
    trigger?.focus()
    trigger?.click()
  }

  return (
    <>
      <PageHeader
        title={homeCopy.title}
        subtitle={`${homeCopy.greeting(now.getHours(), firstName)} · ${format(now, "EEEE, d MMMM")}`}
      />
      <div className="flex max-w-[1100px] flex-col gap-6 px-8 py-6">
        {error ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : (
          <>
            <section
              aria-labelledby="how-title"
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1">
                <h2 id="how-title" className="m-0 text-xl font-bold">
                  {homeCopy.howItWorks.title}
                </h2>
                <p className="m-0 text-sm text-muted-foreground">
                  {homeCopy.howItWorks.subtitle}
                </p>
              </div>
              <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-4">
                {homeCopy.howItWorks.steps.map((step, index) => {
                  const Glyph = stepIcons[index]
                  return (
                    <li
                      key={step.title}
                      className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-black"
                        >
                          {index + 1}
                        </span>
                        <span className="flex size-9 items-center justify-center rounded-md bg-muted">
                          <Glyph size={20} weight="bold" aria-hidden="true" />
                        </span>
                      </div>
                      <span className="text-[15px] leading-tight font-semibold">
                        {step.title}
                      </span>
                      <p className="m-0 flex-1 text-[13px] leading-snug text-muted-foreground">
                        {step.body}
                      </p>
                      <Link
                        to={withService(step.to, serviceId)}
                        className={buttonVariants({
                          variant: index === 0 ? "default" : "outline",
                          size: "sm",
                        })}
                      >
                        {step.link}
                      </Link>
                    </li>
                  )
                })}
              </ol>
            </section>

            <section
              aria-label="Current service"
              className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border bg-card px-5 py-4 text-sm"
            >
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full bg-primary"
              />
              {isLoading ? (
                <Skeleton className="h-4 w-56" />
              ) : service ? (
                <>
                  <span>
                    {homeCopy.service.label} <strong>{service.name}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={focusSwitcher}
                    className="text-[13px] text-foreground underline underline-offset-4 hover:text-link-hover"
                  >
                    {homeCopy.service.switch}
                  </button>
                  <span className="basis-full text-[13px] text-muted-foreground">
                    {homeCopy.service.hint}
                  </span>
                </>
              ) : (
                <>
                  <strong>{homeCopy.service.none}</strong>
                  <span className="text-[13px] text-muted-foreground">
                    {homeCopy.service.noneHint}
                  </span>
                </>
              )}
            </section>
          </>
        )}
      </div>
    </>
  )
}
