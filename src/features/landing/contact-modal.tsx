import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { XIcon } from "@phosphor-icons/react"
import { Link } from "react-router"

import {
  LANDING_COPY,
  type LandingLocale,
} from "@/features/landing/landing-i18n"
import { RegistrationForm } from "@/features/landing/registration-form"

export function ContactModal({
  open,
  onOpenChange,
  onWatchDemo,
  locale = "en",
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onWatchDemo: () => void
  locale?: LandingLocale
}) {
  const t = LANDING_COPY[locale].contactModal

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 isolate z-50 bg-black/35 backdrop-blur-[2px] duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup className="landing-surface fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-1.25rem)] w-[min(520px,calc(100vw-1.25rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-[20px] border border-[#e6e5e0] bg-[#ffffff] p-5 text-[#0a0a0a] shadow-[0_28px_90px_rgba(0,0,0,0.22)] duration-150 outline-none sm:max-h-[calc(100dvh-2rem)] sm:w-[min(520px,calc(100vw-2rem))] sm:gap-5 sm:rounded-[24px] sm:p-7 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <DialogPrimitive.Title className="m-0 font-editorial text-[26px] leading-[1.08] font-normal tracking-[-0.025em] text-[#0a0a0a] sm:text-[32px]">
                {t.title}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="m-0 text-[14px] leading-[1.5] text-[#595959]">
                {t.description}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              aria-label={t.close}
              className="grid size-8 shrink-0 place-items-center rounded-full text-[#525252] transition hover:bg-[#f2f1ed] hover:text-[#0a0a0a]"
            >
              <XIcon size={17} />
            </DialogPrimitive.Close>
          </div>

          <RegistrationForm idPrefix="contact-signup" locale={locale} />

          <div className="flex flex-col items-start gap-2.5 border-t border-[#ecebe6] pt-4 text-[12.5px] text-[#737373] sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => {
                onOpenChange(false)
                onWatchDemo()
              }}
              className="font-medium text-[#0a0a0a] underline underline-offset-4"
            >
              {t.watchDemoLink}
            </button>
            <Link
              to="/login"
              onClick={() => onOpenChange(false)}
              className="font-medium text-[#0a0a0a] underline underline-offset-4"
            >
              {t.signIn}
            </Link>
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
