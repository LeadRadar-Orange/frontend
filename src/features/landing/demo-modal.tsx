import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import {
  PauseIcon,
  PlayIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  XIcon,
} from "@phosphor-icons/react"
import { useEffect, useRef, useState } from "react"
import { Link } from "react-router"

import {
  LANDING_COPY,
  type LandingLocale,
} from "@/features/landing/landing-i18n"
import { LanguageSwitcher } from "@/features/landing/language-switcher"
import { RegistrationForm } from "@/features/landing/registration-form"

const PREVIEW_ACCOUNTS = [
  {
    name: "DHL Group",
    domain: "dhl.com · Logistics",
    signal: "Cloud migration RFP",
    tier: "Hot",
    score: 87,
    pillClass: "bg-[#ff7900] text-[#000000]",
  },
  {
    name: "Siemens Energy",
    domain: "siemens-energy.com · Industrial",
    signal: "New CISO appointed",
    tier: "Hot",
    score: 84,
    pillClass: "bg-[#ff7900] text-[#000000]",
  },
  {
    name: "Maersk Logistics",
    domain: "maersk.com · Shipping",
    signal: "22 edge network roles",
    tier: "Warm",
    score: 68,
    pillClass: "bg-[#ffd200] text-[#000000]",
  },
  {
    name: "Ahold Delhaize",
    domain: "aholddelhaize.com · Retail",
    signal: "EU expansion announced",
    tier: "Warm",
    score: 61,
    pillClass: "bg-[#ffd200] text-[#000000]",
  },
  {
    name: "Allianz SE",
    domain: "allianz.com · Insurance",
    signal: "SOC modernization note",
    tier: "Cold",
    score: 43,
    pillClass: "bg-[#4bb4e6] text-[#000000]",
  },
] as const

/**
 * Split-pane "See it in action" demo modal modeled on the reference layout:
 * - Left pane plays `/brag.mp4` (`frontend/public/brag.mp4`).
 *   If loading fails, a LeadRadar app walkthrough preview is shown as a fallback.
 * - Right pane embeds the inline "Get in touch with us" registration request form.
 */
export function DemoModal({
  open,
  onOpenChange,
  locale = "en",
  onLocaleChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  locale?: LandingLocale
  onLocaleChange: (locale: LandingLocale) => void
}) {
  const t = LANDING_COPY[locale].demoModal
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [videoError, setVideoError] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)

  useEffect(() => {
    if (!open && videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause()
    }
  }, [open])

  const handleTogglePlay = () => {
    const el = videoRef.current
    if (!el || videoError) {
      setIsPlaying((prev) => !prev)
      return
    }
    if (el.paused) {
      void el.play().catch(() => {
        setIsPlaying(false)
      })
    } else {
      el.pause()
    }
  }

  const handleToggleMute = () => {
    const el = videoRef.current
    const nextMuted = !isMuted
    setIsMuted(nextMuted)
    if (el && !videoError) el.muted = nextMuted
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 isolate z-50 bg-black/35 backdrop-blur-[2px] duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup className="landing-surface fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-1rem)] w-[min(1560px,calc(100vw-1rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-y-auto rounded-[18px] border border-[#e6e5e0] bg-[#ffffff] text-[#0a0a0a] shadow-[0_28px_90px_rgba(0,0,0,0.22)] duration-150 outline-none sm:max-h-[calc(100dvh-2.5rem)] sm:w-[min(1560px,calc(100vw-2.5rem))] sm:rounded-[24px] lg:h-[min(92dvh,920px)] lg:overflow-hidden data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
          {/* Top modal bar */}
          <div className="flex shrink-0 items-center justify-between gap-2 px-3.5 py-3 sm:gap-4 sm:px-6 sm:py-4">
            <div className="flex min-w-0 items-center gap-2 text-[#737373]">
              <span className="hidden text-[13px] sm:inline">
                {t.poweredBy}
              </span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#333333"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="shrink-0"
              >
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="4.5" />
                <path d="M12 12 18 6" />
              </svg>
              <span className="truncate font-editorial text-[16px] leading-none font-medium text-[#222222] sm:text-[17px]">
                LeadRadar
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              <LanguageSwitcher
                locale={locale}
                onChange={onLocaleChange}
                compact
              />
              <DialogPrimitive.Close
                aria-label={t.close}
                className="grid size-8 place-items-center rounded-full text-[#525252] transition hover:bg-[#f2f1ed] hover:text-[#0a0a0a]"
              >
                <XIcon size={17} />
              </DialogPrimitive.Close>
            </div>
          </div>

          {/* Two-column body (~70/30 split matching reference modal) */}
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 px-3.5 pb-4 sm:gap-5 sm:px-6 sm:pb-6 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-7 xl:grid-cols-[minmax(0,1fr)_410px]">
            {/* Left pane: soft grey stage with centered 16:9 <video src="/brag.mp4"> */}
            <div className="flex min-h-0 flex-col rounded-[14px] bg-[#e9eaee] p-2.5 sm:rounded-[18px] sm:p-5 lg:p-7">
              <div className="flex min-h-0 flex-1 items-center justify-center">
                <div className="relative aspect-video max-h-full w-full overflow-hidden rounded-[14px] bg-[#ffffff] shadow-[0_14px_40px_rgba(0,0,0,0.08)] lg:max-w-[calc((min(92dvh,920px)-180px)*16/9)]">
                  {!videoError ? (
                    <video
                      ref={videoRef}
                      src="/brag.mp4"
                      controls
                      playsInline
                      preload="metadata"
                      muted={isMuted}
                      onPlay={() => setIsPlaying(true)}
                      onPause={() => setIsPlaying(false)}
                      onEnded={() => setIsPlaying(false)}
                      onVolumeChange={(e) => setIsMuted(e.currentTarget.muted)}
                      onError={() => setVideoError(true)}
                      className="block h-full w-full bg-[#ffffff] object-contain"
                    />
                  ) : (
                    <div className="flex h-full w-full overflow-hidden bg-[#ffffff] text-left">
                      {/* Inner dark sidebar mockup matching reference screenshot */}
                      <div className="hidden w-[22%] min-w-[116px] flex-col justify-between bg-[#111111] p-3.5 text-[#d4d4d4] sm:flex">
                        <div className="flex flex-col gap-4">
                          <div className="flex items-center gap-2 text-[#ffffff]">
                            <span className="grid size-5 place-items-center rounded bg-[#ff7900] text-[#000000]">
                              <svg
                                width="12"
                                height="12"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.4"
                                aria-hidden="true"
                              >
                                <circle cx="12" cy="12" r="8" />
                                <path d="M12 12 17.5 6.5" />
                              </svg>
                            </span>
                            <span className="text-[11.5px] font-semibold">
                              LeadRadar
                            </span>
                          </div>
                          <div className="flex flex-col gap-1 text-[10.5px]">
                            <span className="rounded-md bg-[#262626] px-2 py-1.5 font-medium text-[#ffffff]">
                              Leads
                            </span>
                            <span className="px-2 py-1.5 text-[#9a9a9a]">
                              Companies
                            </span>
                            <span className="px-2 py-1.5 text-[#9a9a9a]">
                              Auto signals
                            </span>
                            <span className="px-2 py-1.5 text-[#9a9a9a]">
                              Dashboard
                            </span>
                          </div>
                        </div>
                        <div className="rounded-md bg-[#1e1e1e] p-2 text-[9.5px] leading-[1.35] text-[#9a9a9a]">
                          <div className="font-medium text-[#e5e5e5]">
                            Cloud Security
                          </div>
                          <div>14 ranked accounts</div>
                        </div>
                      </div>

                      {/* Inner ranked table mockup */}
                      <div className="relative flex flex-1 flex-col p-4 sm:p-5">
                        <div className="flex items-center justify-between border-b border-[#efefef] pb-2.5">
                          <div>
                            <div className="text-[13px] font-semibold text-[#0a0a0a]">
                              {t.fallbackTitle}
                            </div>
                            <div className="text-[10.5px] text-[#737373]">
                              {t.fallbackSubtitle}
                            </div>
                          </div>
                          <span className="rounded-full bg-[#f5f4f0] px-2.5 py-1 text-[10px] font-medium text-[#333333]">
                            {t.fallbackQuotesBadge}
                          </span>
                        </div>

                        <div className="mt-2.5 flex flex-1 flex-col divide-y divide-[#f3f3f1] overflow-hidden">
                          {PREVIEW_ACCOUNTS.map((row) => (
                            <div
                              key={row.name}
                              className="flex items-center justify-between gap-2 py-2 text-[10.5px]"
                            >
                              <div className="min-w-0">
                                <div className="truncate font-semibold text-[#0a0a0a]">
                                  {row.name}
                                </div>
                                <div className="truncate text-[9.5px] text-[#7a7a7a]">
                                  {row.domain}
                                </div>
                              </div>
                              <span className="hidden truncate text-[9.5px] text-[#525252] md:inline">
                                {row.signal}
                              </span>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-semibold tabular-nums ${row.pillClass}`}
                              >
                                {row.tier} {row.score}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Subtle preview video badge */}
                        <div className="pointer-events-none absolute right-3 bottom-3 flex items-center gap-2 rounded-full bg-[#0a0a0a]/90 px-3 py-1.5 text-[10.5px] font-medium text-[#ffffff] shadow-md">
                          <span className="size-1.5 rounded-full bg-[#ff7900]" />
                          <span>
                            {isPlaying
                              ? t.fallbackPreviewPlaying
                              : t.fallbackUnavailable}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom floating playback/audio icon pills matching reference modal */}
              <div className="mt-2.5 flex shrink-0 items-center justify-center gap-3 sm:mt-4">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={isPlaying ? t.pause : t.play}
                  className="grid h-10 w-12 place-items-center rounded-full bg-[#ffffff] text-[#111111] shadow-[0_2px_10px_rgba(0,0,0,0.06)] transition hover:bg-[#f7f6f2]"
                >
                  {isPlaying ? (
                    <PauseIcon size={17} weight="fill" />
                  ) : (
                    <PlayIcon size={17} weight="fill" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={isMuted ? t.unmute : t.mute}
                  className={
                    isMuted
                      ? "grid h-10 w-12 place-items-center rounded-full bg-[#dcdde2] text-[#333333] transition hover:bg-[#cfd1d8]"
                      : "grid h-10 w-12 place-items-center rounded-full bg-[#ffffff] text-[#111111] shadow-[0_2px_10px_rgba(0,0,0,0.06)] transition hover:bg-[#f7f6f2]"
                  }
                >
                  {isMuted ? (
                    <SpeakerSlashIcon size={17} />
                  ) : (
                    <SpeakerHighIcon size={17} />
                  )}
                </button>
              </div>
            </div>

            {/* Right pane: heading, team presence indicator, and inline registration form */}
            <div className="flex min-h-0 flex-col justify-center gap-3.5 overflow-y-auto px-1 py-1 sm:gap-4 sm:px-2 lg:pr-2">
              <div className="flex flex-col gap-1.5">
                <DialogPrimitive.Title className="m-0 text-[21px] leading-[1.15] font-semibold tracking-[-0.025em] text-[#0a0a0a] sm:text-[24px]">
                  {t.title}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="m-0 text-[13.5px] leading-[1.5] text-[#595959]">
                  {t.description}
                </DialogPrimitive.Description>
              </div>

              <div className="flex items-center gap-3 py-0.5">
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#fff3d1_0%,#f7c873_48%,#4bb4e6_100%)]"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#0a0a0a"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <circle cx="12" cy="12" r="7.5" />
                    <path d="M12 12 16.5 7.5" />
                  </svg>
                </span>
                <div className="flex flex-col">
                  <span className="text-[13px] font-semibold text-[#0a0a0a]">
                    {t.teamName}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-[#525252]">
                    <span className="size-1.5 rounded-full bg-[#2f9e66]" />
                    {t.teamStatus}
                  </span>
                </div>
              </div>

              <RegistrationForm idPrefix="demo-signup" locale={locale} />

              <p className="m-0 text-center text-[12px] text-[#737373]">
                {t.haveAccount}{" "}
                <Link
                  to="/login"
                  onClick={() => onOpenChange(false)}
                  className="font-medium text-[#0a0a0a] underline underline-offset-4"
                >
                  {t.signIn}
                </Link>
              </p>
            </div>
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
