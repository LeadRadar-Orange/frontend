import { CaretDownIcon, CheckIcon, GlobeIcon } from "@phosphor-icons/react"
import { useEffect, useRef, useState } from "react"

import {
  LANDING_COPY,
  LANDING_LOCALES,
  type LandingLocale,
} from "@/features/landing/landing-i18n"

export function LanguageSwitcher({
  locale,
  onChange,
  compact = false,
}: {
  locale: LandingLocale
  onChange: (locale: LandingLocale) => void
  compact?: boolean
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const current =
    LANDING_LOCALES.find((item) => item.code === locale) ?? LANDING_LOCALES[0]
  const label = LANDING_COPY[locale].nav.languageLabel

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#e4e3de] bg-[#ffffff] px-3 text-[13px] font-medium text-[#1a1a18] transition hover:bg-[#f7f6f2]"
      >
        <GlobeIcon size={15} className="text-[#52524e]" aria-hidden="true" />
        <span className={compact ? "hidden sm:inline" : "inline"}>
          {current.label}
        </span>
        {compact ? <span className="sm:hidden">{current.short}</span> : null}
        <CaretDownIcon
          size={12}
          className={`text-[#737373] transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label={label}
          className="absolute right-0 z-50 mt-2 min-w-[144px] rounded-2xl border border-[#e6e5e0] bg-[#ffffff] p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.12)]"
        >
          {LANDING_LOCALES.map((item) => {
            const active = item.code === locale
            return (
              <button
                key={item.code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onChange(item.code)
                  setOpen(false)
                }}
                className={
                  active
                    ? "flex w-full items-center justify-between gap-3 rounded-xl bg-[#f5f4f0] px-3 py-2 text-left text-[13px] font-semibold text-[#0a0a0a]"
                    : "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-[#4d4d49] transition hover:bg-[#f7f6f2] hover:text-[#0a0a0a]"
                }
              >
                <span>{item.label}</span>
                {active ? (
                  <CheckIcon size={13} weight="bold" aria-hidden="true" />
                ) : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
