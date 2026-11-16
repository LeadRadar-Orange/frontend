import {
  BellRingingIcon,
  BuildingOfficeIcon,
  CaretDownIcon,
  CrosshairIcon,
  FunnelIcon,
  GaugeIcon,
  HouseIcon,
  ListNumbersIcon,
  QuestionIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  StackIcon,
  type Icon,
} from "@phosphor-icons/react"
import type { ReactNode } from "react"
import { Link, useLocation, useNavigate } from "react-router"
import { cn } from "cn"

import { useListCompanies } from "@/api/generated/accounts/accounts"
import { useUnreadCount } from "@/api/generated/alerts/alerts"
import { useListQuestions } from "@/api/generated/config/config"
import { useGetQuality } from "@/api/generated/feedback/feedback"
import { useListLeads } from "@/api/generated/leads/leads"
import type { UserOut } from "@/api/generated/model"
import { useListRuns } from "@/api/generated/runs/runs"
import { BrandMark } from "@/components/common/brand-mark"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useCurrentService,
  useSelectService,
  withService,
} from "@/hooks/use-current-service"
import { isRunActive } from "@/hooks/use-run-events"
import { useSignOut } from "@/hooks/use-session"
import { roleLabels } from "@/lib/labels"

/** The "You are selling" switcher: the only place a service is chosen. Home links here to switch. */
export const SERVICE_SWITCHER_ID = "service-switcher"

type Item = {
  label: string
  to: string
  icon: Icon
  active: boolean
  trailing?: ReactNode
}

function NavItem({ item }: { item: Item }) {
  const IconComponent = item.icon
  return (
    <Link
      to={item.to}
      aria-current={item.active ? "page" : undefined}
      className={cn(
        "flex h-[38px] items-center gap-2.5 rounded-sm px-2.5 text-sm no-underline shadow-[inset_3px_0_0_transparent] outline-sidebar-ring transition-[background-color,color,box-shadow] duration-200 ease-out focus-visible:outline-2 motion-reduce:transition-none",
        item.active
          ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground shadow-[inset_3px_0_0_var(--primary)] hover:text-sidebar-accent-foreground"
          : "text-sidebar-foreground hover:bg-sidebar-hover hover:text-sidebar-accent-foreground"
      )}
    >
      <IconComponent size={18} aria-hidden="true" />
      <span className="flex-1 truncate">{item.label}</span>
      {item.trailing}
    </Link>
  )
}

function NavGroup({ label, items }: { label?: string; items: Item[] }) {
  return (
    <div className="flex flex-col gap-0.5">
      {label ? (
        <div className="px-2.5 pb-1.5 text-2xs font-semibold tracking-[0.08em] text-sidebar-muted uppercase">
          {label}
        </div>
      ) : null}
      {items.map((item) => (
        <NavItem key={item.label} item={item} />
      ))}
    </div>
  )
}

function CountBadge({
  value,
  tone,
}: {
  value: number
  tone: "primary" | "dark"
}) {
  return (
    <span
      className={cn(
        "rounded px-1.5 py-0.5 text-2xs font-bold",
        tone === "primary"
          ? "bg-primary text-black"
          : "bg-warning-surface text-warning-foreground"
      )}
    >
      {value > 99 ? "99+" : value}
    </span>
  )
}

function ServiceSwitcher() {
  const { serviceId, service, services, isLoading } = useCurrentService()
  const selectService = useSelectService()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        id={SERVICE_SWITCHER_ID}
        disabled={!services.length}
        className="flex h-11 w-full items-center gap-2.5 rounded-md border border-sidebar-border bg-sidebar-input px-3 text-left text-sm text-sidebar-accent-foreground outline-sidebar-ring focus-visible:outline-2 disabled:cursor-default"
      >
        <span
          aria-hidden="true"
          className="size-2 shrink-0 rounded-full bg-primary"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-2xs text-sidebar-subtle">You are selling</span>
          {isLoading ? (
            <Skeleton className="my-0.5 h-4 w-32 bg-sidebar-border" />
          ) : (
            <span className="truncate font-semibold">
              {service?.name ?? "No services yet"}
            </span>
          )}
        </span>
        <CaretDownIcon size={16} aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-[220px]">
        <DropdownMenuRadioGroup
          value={serviceId}
          onValueChange={(value: string) => selectService(value)}
        >
          {services.map((item) => (
            <DropdownMenuRadioItem key={item.id} value={item.id}>
              {item.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function initials(user: UserOut) {
  const name = user.full_name?.trim()
  if (name) {
    const words = name.split(/\s+/)
    return (
      (words[0]?.[0] ?? "") +
      (words.length > 1 ? words[words.length - 1][0] : "")
    ).toUpperCase()
  }
  return user.email.slice(0, 2).toUpperCase()
}

function UserMenu({ me }: { me: UserOut }) {
  const navigate = useNavigate()
  const signOut = useSignOut()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="mt-auto flex w-full items-center gap-2.5 border-t border-sidebar-border p-2.5 text-left text-sidebar-accent-foreground outline-sidebar-ring focus-visible:outline-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-tier-cold text-xs font-bold text-black">
          {initials(me)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[13px] font-semibold">
            {me.full_name || me.email}
          </span>
          <span className="text-xs text-sidebar-subtle">
            {roleLabels[me.role]}
          </span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" className="min-w-[232px]">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{me.email}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {me.role === "admin" ? (
          <DropdownMenuItem onClick={() => void navigate("/settings/users")}>
            Users
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onClick={() => void navigate("/about")}>
          About LeadRadar
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => void signOut().then(() => navigate("/login"))}
        >
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AppSidebar({ me }: { me: UserOut }) {
  const { pathname } = useLocation()
  const { serviceId } = useCurrentService()
  const isAdmin = me.role === "admin"
  const link = (path: string) => withService(path, serviceId)

  const leads = useListLeads(
    { service_id: serviceId, page_size: 1 },
    { query: { enabled: !!serviceId, staleTime: 60_000 } }
  )
  const companies = useListCompanies(
    { page_size: 1 },
    { query: { staleTime: 60_000 } }
  )
  const unread = useUnreadCount({ query: { refetchInterval: 60_000 } })
  const runs = useListRuns(
    { limit: 10 },
    {
      query: {
        refetchInterval: (query) =>
          query.state.data?.some((run) => isRunActive(run.status))
            ? 5_000
            : 60_000,
      },
    }
  )
  const questions = useListQuestions(serviceId ?? "", {
    query: { enabled: !!serviceId },
  })
  const quality = useGetQuality(
    serviceId ? { service_id: serviceId } : undefined,
    { query: { staleTime: 5 * 60_000 } }
  )

  const runActive = runs.data?.some((run) => isRunActive(run.status)) ?? false
  const questionsNeedingWork = (questions.data ?? []).filter(
    (question) => question.is_active && question.keywords_status !== "ready"
  ).length
  const precision =
    quality.data && quality.data.labeled > 0
      ? Math.round(quality.data.precision * 100)
      : null
  const count = (value: number | undefined) =>
    value ? <span className="text-xs text-sidebar-muted">{value}</span> : null

  const main: Item[] = [
    { label: "Home", to: link("/"), icon: HouseIcon, active: pathname === "/" },
    {
      label: "Leads",
      to: link("/leads"),
      icon: ListNumbersIcon,
      // A company page is a lead card: keep "Leads" lit while one is open.
      active: pathname === "/leads" || pathname.startsWith("/companies/"),
      trailing: count(leads.data?.total),
    },
    {
      label: "Companies",
      to: link("/companies"),
      icon: BuildingOfficeIcon,
      active: pathname === "/companies",
      trailing: count(companies.data?.total),
    },
    {
      label: "Auto signals",
      to: link("/auto-signals"),
      icon: BellRingingIcon,
      active: pathname.startsWith("/auto-signals"),
      trailing: unread.data?.count ? (
        <CountBadge value={unread.data.count} tone="primary" />
      ) : null,
    },
    {
      label: "Dashboard",
      to: link("/dashboard"),
      icon: GaugeIcon,
      active: pathname.startsWith("/dashboard"),
      trailing: runActive ? (
        <span
          role="img"
          aria-label="Analysis running"
          className="size-2 rounded-full bg-live"
        />
      ) : null,
    },
  ]
  const settingsPath = (section: string) => {
    if (serviceId) return `/settings/${serviceId}/${section}`
    return isAdmin ? "/settings/services" : "/leads"
  }
  const tuning: Item[] = [
    {
      label: "Signal questions",
      to: settingsPath("questions"),
      icon: QuestionIcon,
      active: pathname.endsWith("/questions"),
      trailing: questionsNeedingWork ? (
        <CountBadge value={questionsNeedingWork} tone="dark" />
      ) : null,
    },
    {
      label: "Ideal customer",
      to: settingsPath("icp"),
      icon: CrosshairIcon,
      active: pathname.endsWith("/icp"),
    },
  ]
  const configure: Item[] = [
    {
      label: "Services",
      to: link("/settings/services"),
      icon: StackIcon,
      active: pathname.startsWith("/settings/services"),
    },
    ...tuning,
    {
      label: "Rules",
      to: settingsPath("rules"),
      icon: FunnelIcon,
      active: pathname.endsWith("/rules"),
    },
    {
      label: "Scoring",
      to: settingsPath("scoring"),
      icon: SlidersHorizontalIcon,
      active: pathname.endsWith("/scoring"),
    },
  ]
  const insight: Item[] = [
    {
      label: "Accuracy",
      to: link("/quality"),
      icon: ShieldCheckIcon,
      active: pathname.startsWith("/quality"),
      trailing:
        precision !== null ? (
          <span
            className={cn(
              "text-xs font-semibold",
              precision >= 80
                ? "text-live"
                : precision >= 60
                  ? "text-warning"
                  : "text-negative-strong"
            )}
          >
            {precision}%
          </span>
        ) : null,
    },
  ]

  const orgName = import.meta.env.VITE_ORG_NAME

  return (
    <nav
      aria-label="Main"
      className="sticky top-0 flex h-svh w-[248px] shrink-0 flex-col gap-5 overflow-y-auto border-r border-sidebar-border bg-sidebar px-3.5 py-5 text-sidebar-accent-foreground"
    >
      <Link
        to={link("/")}
        className="flex items-center gap-2.5 px-1.5 text-sidebar-accent-foreground no-underline hover:text-sidebar-accent-foreground"
      >
        <BrandMark />
        <span className="flex flex-col">
          <span className="text-base font-bold">LeadRadar</span>
          {orgName ? (
            <span className="text-xs text-sidebar-subtle">{orgName}</span>
          ) : null}
        </span>
      </Link>
      <ServiceSwitcher />
      <NavGroup items={main} />
      {isAdmin ? (
        <NavGroup label="Settings · admin" items={configure} />
      ) : (
        <NavGroup label="Settings" items={tuning} />
      )}
      <NavGroup label="Insight" items={insight} />
      <UserMenu me={me} />
    </nav>
  )
}
