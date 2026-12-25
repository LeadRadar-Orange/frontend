import {
  ArrowUpRightIcon,
  QuotesIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react"
import { useState } from "react"

import type { LandingCopy, SampleLead } from "@/features/landing/landing-i18n"

const TIER_STYLES: Record<SampleLead["tier"], string> = {
  Hot: "bg-[#ff7900] text-[#000000]",
  Warm: "bg-[#ffd200] text-[#000000]",
  Cold: "bg-[#4bb4e6] text-[#000000]",
}

export function ProductPreview({ copy }: { copy: LandingCopy["product"] }) {
  const [activeId, setActiveId] = useState(copy.serviceTabs[0].id)
  const active =
    copy.serviceTabs.find((tab) => tab.id === activeId) ?? copy.serviceTabs[0]

  return (
    <section
      id="product"
      className="mx-auto max-w-[1160px] scroll-mt-20 px-4 pt-10 pb-14 sm:px-6 md:px-10 md:pt-14 md:pb-24"
    >
      <div className="mx-auto max-w-[680px] text-center">
        <p className="m-0 text-[12px] font-medium tracking-[0.14em] text-[#737373] uppercase">
          {copy.eyebrow}
        </p>
        <h2 className="mt-3 font-editorial text-[28px] leading-[1.1] font-normal tracking-[-0.025em] text-balance text-[#0a0a0a] sm:text-[42px] lg:text-[46px]">
          {copy.heading}
        </h2>
        <p className="mt-3.5 text-[14.5px] leading-[1.55] text-[#595959] sm:mt-4 sm:text-[15.5px]">
          {copy.subtitle}
        </p>
      </div>

      {/* Service switcher pills */}
      <div
        role="tablist"
        aria-label={copy.tabsAriaLabel}
        className="mt-7 flex flex-wrap items-center justify-center gap-2 sm:mt-10"
      >
        {copy.serviceTabs.map((tab) => {
          const selected = tab.id === active.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveId(tab.id)}
              className={
                selected
                  ? "rounded-full bg-[#0a0a0a] px-3.5 py-2 text-[12.5px] font-medium text-[#ffffff] transition sm:px-4 sm:text-[13px]"
                  : "rounded-full bg-[#f2f1ed] px-3.5 py-2 text-[12.5px] font-medium text-[#333333] transition hover:bg-[#e7e5de] sm:px-4 sm:text-[13px]"
              }
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      <p className="mt-4 text-center text-[13px] text-[#737373]">
        {active.summary}
      </p>

      {/* Account evidence cards */}
      <div className="mt-6 grid gap-4 sm:mt-8 sm:gap-5 md:grid-cols-2">
        {active.leads.map((lead) => (
          <article
            key={lead.company}
            className="flex flex-col justify-between gap-4 rounded-[20px] border border-[#e7e6e1] bg-[#ffffff] p-5 shadow-[0_10px_30px_rgba(0,0,0,0.03)] sm:gap-5 sm:rounded-[22px] sm:p-7"
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-2.5 sm:flex-nowrap sm:gap-4">
                <div className="min-w-0">
                  <h3 className="m-0 text-[18px] font-semibold tracking-[-0.02em] text-[#0a0a0a] sm:text-[20px]">
                    {lead.company}
                  </h3>
                  <p className="mt-1 text-[12.5px] text-[#6b6b66] sm:text-[13px]">
                    {lead.meta}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold tabular-nums ${TIER_STYLES[lead.tier]}`}
                >
                  {copy.tiers[lead.tier]} · {lead.score}
                </span>
              </div>

              <p className="m-0 text-[14.5px] leading-[1.55] text-[#1f1f1d]">
                {lead.hook}
              </p>

              <blockquote className="m-0 rounded-2xl border border-[#ecebe6] bg-[#faf9f6] p-4">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium tracking-[0.06em] text-[#737373] uppercase">
                  <QuotesIcon size={13} weight="fill" aria-hidden="true" />
                  <span>{copy.verbatimLabel}</span>
                </div>
                <p className="m-0 font-editorial text-[15.5px] leading-[1.5] text-[#1a1a18] italic">
                  &ldquo;{lead.quote}&rdquo;
                </p>
                <div className="mt-2.5 flex items-center gap-1 text-[12px] text-[#6b6b66]">
                  <span>{lead.source}</span>
                  <ArrowUpRightIcon size={12} aria-hidden="true" />
                </div>
              </blockquote>
            </div>

            <div className="flex items-start gap-2 border-t border-[#efeee9] pt-4 text-[12.5px] text-[#595959]">
              <WarningCircleIcon
                size={15}
                className="mt-0.5 shrink-0 text-[#8a6d00]"
                aria-hidden="true"
              />
              <span>
                <strong className="font-medium text-[#222222]">
                  {copy.blockerLabel}
                </strong>{" "}
                {lead.blocker}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
