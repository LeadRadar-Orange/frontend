import {
  EnvelopeSimpleIcon,
  LinkedinLogoIcon,
  PhoneIcon,
  UserIcon,
} from "@phosphor-icons/react"
import type { ReactNode } from "react"

import type { CompanyOut } from "@/api/generated/model"
import { Card } from "@/components/ui/card"
import { linkedinSearchUrl } from "@/lib/linkedin"

import { ExternalLink } from "./external-link"

const rowClass =
  "group flex min-h-11 items-center justify-between gap-3 border-b border-subtle py-2 text-sm no-underline last:border-b-0"
const hintClass =
  "shrink-0 text-[13px] text-muted-foreground group-hover:text-link-hover"

function ContactRow({
  icon,
  label,
  hint,
  href,
  external = false,
}: {
  icon: ReactNode
  label: string
  hint: string
  href: string
  external?: boolean
}) {
  const body = (
    <>
      <span className="flex min-w-0 items-center gap-2 group-hover:text-link-hover">
        <span className="shrink-0 text-muted-foreground">{icon}</span>
        <span className="truncate">{label}</span>
      </span>
      <span className={hintClass}>{hint}</span>
    </>
  )
  return external ? (
    <ExternalLink href={href} className={rowClass}>
      {body}
    </ExternalLink>
  ) : (
    <a href={href} className={rowClass}>
      {body}
    </a>
  )
}

/**
 * Public contacts the resolver found (CEO from Wikidata, addresses and numbers from the website's imprint /
 * contact pages), then the service roles as LinkedIn people searches; LeadRadar never calls LinkedIn itself.
 */
export function DecisionMakersCard({
  titles,
  company,
}: {
  titles: string[]
  company: CompanyOut
}) {
  const emails = company.emails ?? []
  const phones = company.phones ?? []
  const hasContacts =
    !!company.ceo || !!company.linkedin_url || emails.length || phones.length

  return (
    <Card>
      <h2 className="m-0 text-base font-bold">People to contact</h2>
      {hasContacts ? (
        <div className="flex flex-col" data-testid="company-contacts">
          {company.ceo ? (
            <ContactRow
              icon={<UserIcon size={16} aria-hidden="true" />}
              label={`${company.ceo} · CEO`}
              hint="Find on LinkedIn ↗"
              href={linkedinSearchUrl(company.ceo, company.name)}
              external
            />
          ) : null}
          {emails.map((email) => (
            <ContactRow
              key={email}
              icon={<EnvelopeSimpleIcon size={16} aria-hidden="true" />}
              label={email}
              hint="E-mail"
              href={`mailto:${email}`}
            />
          ))}
          {phones.map((phone) => (
            <ContactRow
              key={phone}
              icon={<PhoneIcon size={16} aria-hidden="true" />}
              label={phone}
              hint="Call"
              href={`tel:${phone.replace(/[^\d+]/g, "")}`}
            />
          ))}
          {company.linkedin_url ? (
            <ContactRow
              icon={<LinkedinLogoIcon size={16} aria-hidden="true" />}
              label="Company page"
              hint="LinkedIn ↗"
              href={company.linkedin_url}
              external
            />
          ) : null}
        </div>
      ) : (
        <p className="m-0 text-[13px] leading-[1.4] text-muted-foreground">
          No public e-mail or phone found on the website yet. Re-analyze to look
          again.
        </p>
      )}
      <p className="m-0 text-[13px] leading-[1.4] text-muted-foreground">
        The roles that usually buy this service. Each link opens a LinkedIn
        search in a new tab.
      </p>
      <div className="flex flex-col">
        {titles.map((title) => (
          <ExternalLink
            key={title}
            href={linkedinSearchUrl(title, company.name)}
            className="group flex h-11 items-center justify-between gap-3 border-b border-subtle text-sm no-underline last:border-b-0"
          >
            <span className="truncate group-hover:text-link-hover">
              {title}
            </span>
            <span className={hintClass}>Find on LinkedIn ↗</span>
          </ExternalLink>
        ))}
      </div>
    </Card>
  )
}
