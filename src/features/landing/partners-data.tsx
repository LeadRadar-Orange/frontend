import type { ReactNode } from "react"

/**
 * Monochrome partner logo strip shown below the hero wave.
 * To add more partners later, append entries to `PARTNERS` (or return an
 * `<img src="/partners/foo.svg" alt="..." className="h-10 w-auto" />`).
 */
type PartnerItem = {
  id: string
  name: string
  renderLogo: () => ReactNode
}

const PARTNERS: PartnerItem[] = [
  {
    id: "orange",
    name: "Orange",
    renderLogo: () => (
      <span className="inline-flex items-center gap-2.5 text-[#0a0a0a] sm:gap-3.5">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="size-8 sm:size-11"
        >
          <rect x="2" y="2" width="20" height="20" rx="2" fill="currentColor" />
          <text
            x="4.4"
            y="18.2"
            fill="#ffffff"
            fontSize="7.4"
            fontWeight="700"
            fontFamily="Geist Variable, system-ui, sans-serif"
            letterSpacing="-0.03em"
          >
            TM
          </text>
        </svg>
        <span className="text-[26px] leading-none font-bold tracking-[-0.04em] sm:text-[34px]">
          orange
        </span>
      </span>
    ),
  },
]

export function PartnersStrip({
  heading = "Our partners",
}: {
  heading?: string
}) {
  return (
    <section
      id="partners"
      aria-labelledby="partners-heading"
      className="mx-auto mt-5 w-full max-w-[1160px] scroll-mt-24 px-4 pb-2 sm:mt-8 sm:px-6 sm:pb-4 md:px-10"
    >
      <h2
        id="partners-heading"
        className="m-0 text-center text-[12px] font-medium tracking-[0.18em] text-[#595959] uppercase sm:text-[14px]"
      >
        {heading}
      </h2>

      <ul className="m-0 mt-5 flex list-none flex-wrap items-center justify-center gap-x-10 gap-y-5 p-0 sm:mt-7 sm:gap-x-12 sm:gap-y-6">
        {PARTNERS.map((partner) => (
          <li key={partner.id} aria-label={partner.name}>
            {partner.renderLogo()}
          </li>
        ))}
      </ul>
    </section>
  )
}
