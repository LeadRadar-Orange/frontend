import { ListIcon, XIcon } from "@phosphor-icons/react"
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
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
    <div className="landing-surface min-h-svh overflow-x-clip bg-[#ffffff] text-[#0a0a0a]">
      {/* Sticky editorial header */}
      <header
        className={`sticky top-0 z-40 bg-[#ffffff]/92 backdrop-blur-md ${
          mobileMenuOpen ? "border-b border-[#ecebe6] sm:border-b-0" : ""
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-4 sm:h-[76px] sm:gap-4 sm:px-6 md:px-10">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex shrink-0 items-center gap-2 text-[#0a0a0a] no-underline sm:gap-2.5"
          >
            <RadarGlyph size={20} className="text-[#0a0a0a] sm:size-[22px]" />
            <span className="font-editorial text-[20px] leading-none font-medium tracking-[-0.025em] sm:text-[24px]">
              LeadRadar
            </span>
          </Link>

          <nav
            aria-label={copy.nav.ariaLabel}
            className="flex items-center gap-2.5 sm:gap-5 lg:gap-6"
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
              className="hidden text-[14px] font-medium text-[#111111] transition hover:text-[#0a0a0a] sm:inline-flex"
            >
              {copy.nav.signIn}
            </Link>
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="hidden h-10 shrink-0 items-center justify-center rounded-full bg-[#0a0a0a] px-5 text-[13.5px] font-medium text-[#ffffff] transition hover:bg-[#222222] sm:inline-flex"
            >
              {copy.nav.getInTouch}
            </button>
            <button
              type="button"
              aria-label={
                mobileMenuOpen ? copy.nav.closeMenu : copy.nav.openMenu
              }
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="grid size-9 shrink-0 place-items-center rounded-full border border-[#e4e3de] bg-[#ffffff] text-[#0a0a0a] transition hover:bg-[#f7f6f2] sm:hidden"
            >
              {mobileMenuOpen ? <XIcon size={18} /> : <ListIcon size={18} />}
            </button>
          </nav>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen ? (
          <div className="border-t border-[#ecebe6] bg-[#ffffff] px-4 pt-3 pb-5 shadow-[0_18px_40px_rgba(0,0,0,0.08)] sm:hidden">
            <div className="flex flex-col">
              <a
                href="#product"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 text-[15px] font-medium text-[#1a1a18]"
              >
                {copy.nav.product}
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 text-[15px] font-medium text-[#1a1a18]"
              >
                {copy.nav.howItWorks}
              </a>
              <a
                href="#partners"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 text-[15px] font-medium text-[#1a1a18]"
              >
                {copy.nav.partners}
              </a>
            </div>
            <div className="mt-3 flex flex-col gap-2.5 border-t border-[#efeee9] pt-4">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  setContactOpen(true)
                }}
                className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#0a0a0a] px-5 text-[14px] font-medium text-[#ffffff] transition hover:bg-[#222222]"
              >
                {copy.nav.getInTouch}
              </button>
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#f2f1ed] px-5 text-[14px] font-medium text-[#0a0a0a] transition hover:bg-[#e5e3dc]"
              >
                {copy.nav.signIn}
              </Link>
            </div>
          </div>
        ) : null}
      </header>

      <main>
        {/* Hero section closely matching the airy editorial reference */}
        <section className="flex flex-col items-center pt-8 pb-2 sm:pt-20 sm:pb-4 md:pt-24">
          <div className="mx-auto w-full max-w-[920px] px-4 text-center sm:px-6">
            <h1 className="m-0 font-editorial text-[34px] leading-[1.08] font-normal tracking-[-0.03em] text-balance text-[#0a0a0a] sm:text-[58px] sm:leading-[1.04] lg:text-[74px]">
              {copy.hero.headlineLine1} <br className="hidden sm:inline" />
              {copy.hero.headlineLine2}
            </h1>
            <p className="mx-auto mt-4 max-w-[580px] text-[15px] leading-[1.55] text-[#4d4d49] sm:mt-5 sm:text-[16.5px]">
              {copy.hero.subtitle}
            </p>

            <div className="mx-auto mt-7 flex w-full max-w-[340px] flex-col items-stretch justify-center gap-2.5 sm:mt-8 sm:max-w-none sm:flex-row sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={() => setDemoOpen(true)}
                className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-[#0a0a0a] px-6 text-[14px] font-medium text-[#ffffff] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#222222] hover:shadow-[0_10px_28px_rgba(0,0,0,0.14)] sm:h-11"
              >
                <RadarGlyph size={16} className="text-[#ffffff]" />
                <span>{copy.hero.seeInAction}</span>
              </button>
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="inline-flex h-12 items-center justify-center rounded-full bg-[#f2f1ed] px-6 text-[14px] font-medium text-[#0a0a0a] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#e5e3dc] hover:shadow-[0_8px_22px_rgba(0,0,0,0.08)] sm:h-11"
              >
                {copy.hero.getInTouch}
              </button>
            </div>
          </div>

          {/* Full-bleed translucent silk wave */}
          <div className="mt-6 w-full sm:mt-10">
            <HeroWave />
          </div>

          {/* Monochrome partner bar */}
          <PartnersStrip heading={copy.partners.heading} />
        </section>

        {/* Interactive ranked-evidence showcase */}
        <ProductPreview copy={copy.product} />

        {/* How it works band */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-y border-[#ecebe6] bg-[#faf9f6] py-14 sm:py-20 md:py-28"
        >
          <div className="mx-auto max-w-[1160px] px-4 sm:px-6 md:px-10">
            <div className="max-w-[620px]">
              <p className="m-0 text-[12px] font-medium tracking-[0.14em] text-[#737373] uppercase">
                {copy.howItWorks.eyebrow}
              </p>
              <h2 className="mt-3 font-editorial text-[28px] leading-[1.1] font-normal tracking-[-0.025em] text-balance text-[#0a0a0a] sm:text-[42px] lg:text-[46px]">
                {copy.howItWorks.heading}
              </h2>
            </div>

            <div className="mt-9 grid gap-7 sm:mt-14 sm:gap-10 md:grid-cols-3 md:gap-8">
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
        <section className="mx-auto max-w-[1160px] px-4 py-14 sm:px-6 sm:py-20 md:px-10 md:py-28">
          <div className="grid gap-8 sm:gap-10 md:grid-cols-3 md:gap-12">
            {copy.trustPillars.map((pillar) => (
              <div key={pillar.title} className="flex flex-col gap-2.5">
                <h3 className="m-0 font-editorial text-[22px] leading-[1.15] font-normal tracking-[-0.02em] text-[#0a0a0a] sm:text-[26px]">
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
        <section className="border-t border-[#ecebe6] bg-[#faf9f6] py-16 sm:py-24">
          <div className="mx-auto max-w-[760px] px-4 text-center sm:px-6">
            <h2 className="m-0 font-editorial text-[30px] leading-[1.08] font-normal tracking-[-0.025em] text-balance text-[#0a0a0a] sm:text-[48px] lg:text-[52px]">
              {copy.closingCta.headlineLine1}{" "}
              <br className="hidden sm:inline" />
              {copy.closingCta.headlineLine2}
            </h2>
            <p className="mx-auto mt-4 max-w-[480px] text-[15px] leading-[1.55] text-[#595959] sm:text-[15.5px]">
              {copy.closingCta.subtitle}
            </p>
            <div className="mx-auto mt-7 flex w-full max-w-[340px] flex-col items-stretch justify-center gap-2.5 sm:mt-8 sm:max-w-none sm:flex-row sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={() => setDemoOpen(true)}
                className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-[#0a0a0a] px-6 text-[14px] font-medium text-[#ffffff] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#222222] hover:shadow-[0_10px_28px_rgba(0,0,0,0.14)] sm:h-11"
              >
                <RadarGlyph size={16} className="text-[#ffffff]" />
                <span>{copy.closingCta.seeInAction}</span>
              </button>
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="inline-flex h-12 items-center justify-center rounded-full bg-[#eae8e1] px-6 text-[14px] font-medium text-[#0a0a0a] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#dfddd4] hover:shadow-[0_8px_22px_rgba(0,0,0,0.08)] sm:h-11"
              >
                {copy.closingCta.getInTouch}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Minimalist footer */}
      <footer className="border-t border-[#ecebe6] bg-[#ffffff] py-8 sm:py-10">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-5 px-4 sm:flex-row sm:gap-6 sm:px-6 md:px-10">
          <div className="flex items-center gap-2.5 text-[#0a0a0a]">
            <RadarGlyph size={18} className="text-[#0a0a0a]" />
            <span className="font-editorial text-[20px] leading-none font-medium tracking-[-0.02em]">
              LeadRadar
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-[13px] text-[#595959] sm:gap-6 sm:text-[13.5px]">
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
