import { useState } from "react"
import { Link, useSearchParams } from "react-router"

import { ContactModal } from "@/features/landing/contact-modal"
import { DemoModal } from "@/features/landing/demo-modal"
import { HeroWave } from "@/features/landing/hero-wave"
import {
  LANDING_COPY,
  readStoredLandingLocale,
  storeLandingLocale,
  type LandingLocale,
} from "@/features/landing/landing-i18n"
import { LanguageSwitcher } from "@/features/landing/language-switcher"
import { PartnersStrip } from "@/features/landing/partners-data"
import { ProductPreview } from "@/features/landing/product-preview"

function RadarGlyph({
  size = 18,
  className = "",
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4.6" />
      <path d="M12 12 18.4 5.6" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function LandingPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [locale, setLocaleState] = useState<LandingLocale>(
    readStoredLandingLocale
  )
  const [demoOpen, setDemoOpen] = useState(false)
  const [contactOpen, setContactOpen] = useState(
    () => searchParams.get("contact") === "1"
  )

  const handleContactOpenChange = (open: boolean) => {
    setContactOpen(open)
    if (!open && searchParams.has("contact")) {
      const next = new URLSearchParams(searchParams)
      next.delete("contact")
      setSearchParams(next, { replace: true })
    }
  }

  const handleLocaleChange = (next: LandingLocale) => {
    setLocaleState(next)
    storeLandingLocale(next)
  }

  const copy = LANDING_COPY[locale]

  return (
    <div className="landing-surface min-h-svh bg-[#ffffff] text-[#0a0a0a]">
      {/* Sticky editorial header */}
      <header className="sticky top-0 z-40 bg-[#ffffff]/90 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 md:px-10">
          <Link
            to="/"
            className="inline-flex shrink-0 items-center gap-2.5 text-[#0a0a0a] no-underline"
          >
            <RadarGlyph size={22} className="text-[#0a0a0a]" />
            <span className="font-editorial text-[24px] leading-none font-medium tracking-[-0.025em]">
              LeadRadar
            </span>
          </Link>

          <nav
            aria-label={copy.nav.ariaLabel}
            className="flex items-center gap-3 sm:gap-5 lg:gap-6"
          >
            <a
              href="#product"
              className="hidden text-[14px] text-[#3a3a37] transition hover:text-[#0a0a0a] md:inline-block"
            >
              {copy.nav.product}
            </a>
            <a
              href="#how-it-works"
              className="hidden text-[14px] text-[#3a3a37] transition hover:text-[#0a0a0a] md:inline-block"
            >
              {copy.nav.howItWorks}
            </a>
            <a
              href="#partners"
              className="hidden text-[14px] text-[#3a3a37] transition hover:text-[#0a0a0a] xl:inline-block"
            >
              {copy.nav.partners}
            </a>
            <LanguageSwitcher
              locale={locale}
              onChange={handleLocaleChange}
              compact
            />
            <Link
              to="/login"
              className="text-[14px] font-medium text-[#111111] transition hover:text-[#0a0a0a]"
            >
              {copy.nav.signIn}
            </Link>
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#0a0a0a] px-4 text-[13px] font-medium text-[#ffffff] transition hover:bg-[#222222] sm:px-5 sm:text-[13.5px]"
            >
              {copy.nav.getInTouch}
            </button>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero section closely matching the airy editorial reference */}
        <section className="flex flex-col items-center pt-12 pb-4 sm:pt-20 md:pt-24">
          <div className="mx-auto max-w-[920px] px-6 text-center">
            <h1 className="m-0 font-editorial text-[44px] leading-[1.05] font-normal tracking-[-0.03em] text-[#0a0a0a] sm:text-[62px] lg:text-[74px]">
              {copy.hero.headlineLine1} <br />
              {copy.hero.headlineLine2}
            </h1>
            <p className="mx-auto mt-5 max-w-[580px] text-[15.5px] leading-[1.55] text-[#4d4d49] sm:text-[16.5px]">
              {copy.hero.subtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDemoOpen(true)}
                className="inline-flex h-11 items-center justify-center gap-2.5 rounded-full bg-[#0a0a0a] px-6 text-[14px] font-medium text-[#ffffff] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#222222] hover:shadow-[0_10px_28px_rgba(0,0,0,0.14)]"
              >
                <RadarGlyph size={16} className="text-[#ffffff]" />
                <span>{copy.hero.seeInAction}</span>
              </button>
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="inline-flex h-11 items-center justify-center rounded-full bg-[#f2f1ed] px-6 text-[14px] font-medium text-[#0a0a0a] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#e5e3dc] hover:shadow-[0_8px_22px_rgba(0,0,0,0.08)]"
              >
                {copy.hero.getInTouch}
              </button>
            </div>
          </div>

          {/* Full-bleed translucent silk wave */}
          <div className="mt-8 w-full sm:mt-10">
            <HeroWave />
          </div>

          {/* Monochrome partner carousel */}
          <PartnersStrip heading={copy.partners.heading} />
        </section>

        {/* Interactive ranked-evidence showcase */}
        <ProductPreview copy={copy.product} />

        {/* How it works band */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-y border-[#ecebe6] bg-[#faf9f6] py-24 md:py-28"
        >
          <div className="mx-auto max-w-[1160px] px-6 md:px-10">
            <div className="max-w-[620px]">
              <p className="m-0 text-[12px] font-medium tracking-[0.14em] text-[#737373] uppercase">
                {copy.howItWorks.eyebrow}
              </p>
              <h2 className="mt-3 font-editorial text-[36px] leading-[1.08] font-normal tracking-[-0.025em] text-[#0a0a0a] sm:text-[46px]">
                {copy.howItWorks.heading}
              </h2>
            </div>

            <div className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
              {copy.howItWorks.steps.map((step) => (
                <div
                  key={step.number}
                  className="flex flex-col gap-3 border-t border-[#dddbd3] pt-6"
                >
                  <span className="font-mono text-[12px] font-medium text-[#737373]">
                    {step.number}
                  </span>
                  <h3 className="m-0 text-[19px] font-semibold tracking-[-0.02em] text-[#0a0a0a]">
                    {step.title}
                  </h3>
                  <p className="m-0 text-[14.5px] leading-[1.6] text-[#52524e]">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Trust pillars */}
        <section className="mx-auto max-w-[1160px] px-6 py-24 md:px-10 md:py-28">
          <div className="grid gap-10 md:grid-cols-3 md:gap-12">
            {copy.trustPillars.map((pillar) => (
              <div key={pillar.title} className="flex flex-col gap-2.5">
                <h3 className="m-0 font-editorial text-[26px] leading-[1.15] font-normal tracking-[-0.02em] text-[#0a0a0a]">
                  {pillar.title}
                </h3>
                <p className="m-0 text-[14.5px] leading-[1.6] text-[#595959]">
                  {pillar.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Closing editorial CTA */}
        <section className="border-t border-[#ecebe6] bg-[#faf9f6] py-24">
          <div className="mx-auto max-w-[760px] px-6 text-center">
            <h2 className="m-0 font-editorial text-[38px] leading-[1.06] font-normal tracking-[-0.025em] text-[#0a0a0a] sm:text-[52px]">
              {copy.closingCta.headlineLine1} <br />
              {copy.closingCta.headlineLine2}
            </h2>
            <p className="mx-auto mt-4 max-w-[480px] text-[15.5px] leading-[1.55] text-[#595959]">
              {copy.closingCta.subtitle}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDemoOpen(true)}
                className="inline-flex h-11 items-center justify-center gap-2.5 rounded-full bg-[#0a0a0a] px-6 text-[14px] font-medium text-[#ffffff] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#222222] hover:shadow-[0_10px_28px_rgba(0,0,0,0.14)]"
              >
                <RadarGlyph size={16} className="text-[#ffffff]" />
                <span>{copy.closingCta.seeInAction}</span>
              </button>
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="inline-flex h-11 items-center justify-center rounded-full bg-[#eae8e1] px-6 text-[14px] font-medium text-[#0a0a0a] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#dfddd4] hover:shadow-[0_8px_22px_rgba(0,0,0,0.08)]"
              >
                {copy.closingCta.getInTouch}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Minimalist footer */}
      <footer className="border-t border-[#ecebe6] bg-[#ffffff] py-10">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-6 px-6 sm:flex-row md:px-10">
          <div className="flex items-center gap-2.5 text-[#0a0a0a]">
            <RadarGlyph size={18} className="text-[#0a0a0a]" />
            <span className="font-editorial text-[20px] leading-none font-medium tracking-[-0.02em]">
              LeadRadar
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 text-[13.5px] text-[#595959]">
            <a href="#product" className="hover:text-[#0a0a0a]">
              {copy.footer.product}
            </a>
            <a href="#how-it-works" className="hover:text-[#0a0a0a]">
              {copy.footer.howItWorks}
            </a>
            <a href="#partners" className="hover:text-[#0a0a0a]">
              {copy.footer.partners}
            </a>
            <Link to="/about" className="hover:text-[#0a0a0a]">
              {copy.footer.productBrief}
            </Link>
            <Link
              to="/login"
              className="font-medium text-[#0a0a0a] hover:text-[#0a0a0a]"
            >
              {copy.footer.signIn}
            </Link>
          </div>
        </div>
      </footer>

      <DemoModal
        open={demoOpen}
        onOpenChange={setDemoOpen}
        locale={locale}
        onLocaleChange={handleLocaleChange}
      />
      <ContactModal
        open={contactOpen}
        onOpenChange={handleContactOpenChange}
        onWatchDemo={() => setDemoOpen(true)}
        locale={locale}
      />
    </div>
  )
}
