import { zodResolver } from "@hookform/resolvers/zod"
import { CheckCircleIcon } from "@phosphor-icons/react"
import { useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { ApiError, errorMessage, fieldErrors } from "@/api/mutator"
import {
  LANDING_COPY,
  type LandingLocale,
} from "@/features/landing/landing-i18n"
import {
  submitRegistrationRequest,
  type RegistrationRequestResponse,
} from "@/features/landing/signup-api"

type Values = {
  work_email: string
  company_name: string
}

const inputClass =
  "h-11 w-full rounded-xl border border-[#dcdbd6] bg-[#ffffff] px-3.5 text-[16px] text-[#0a0a0a] outline-none transition placeholder:text-[#9a9a95] focus:border-[#0a0a0a] focus:ring-2 focus:ring-[#0a0a0a]/10 aria-invalid:border-[#cd3c14] sm:text-[14px]"

const labelClass = "text-[13px] font-medium text-[#222222]"

export function RegistrationForm({
  idPrefix = "signup",
  locale = "en",
  onSuccess,
}: {
  idPrefix?: string
  locale?: LandingLocale
  onSuccess?: () => void
}) {
  const t = LANDING_COPY[locale].form
  const [submitted, setSubmitted] =
    useState<RegistrationRequestResponse | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const schema = useMemo(
    () =>
      z.object({
        work_email: z.email(t.emailInvalid),
        company_name: z
          .string()
          .trim()
          .min(1, t.companyRequired)
          .max(255, t.companyTooLong),
      }),
    [t.emailInvalid, t.companyRequired, t.companyTooLong]
  )

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      work_email: "",
      company_name: "",
    },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitError(null)
    setIsSubmitting(true)
    try {
      const email = values.work_email.trim()
      const company = values.company_name.trim()
      const response = await submitRegistrationRequest({
        company_name: company,
        work_email: email,
        // Backend requires min_length=1 for these fields; populate cleanly until backend relaxes them.
        contact_name: email.split("@")[0] || "Not provided",
        country: "Not provided",
        phone: "Not provided",
        note: "",
      })
      setSubmitted(response)
      onSuccess?.()
    } catch (error) {
      const mapped = fieldErrors(error)
      const validKeys = ["work_email", "company_name"] as const
      let hasFieldError = false
      for (const key of validKeys) {
        if (mapped[key]) {
          form.setError(key, { message: mapped[key] })
          hasFieldError = true
        }
      }
      if (
        error instanceof ApiError &&
        (error.status === 429 || error.code === "rate_limited")
      ) {
        setSubmitError(t.rateLimitedError)
      } else if (!hasFieldError) {
        setSubmitError(errorMessage(error))
      } else {
        setSubmitError(t.checkFieldsError)
      }
    } finally {
      setIsSubmitting(false)
    }
  })

  if (submitted) {
    return (
      <div
        role="status"
        className="flex flex-col items-start gap-3 rounded-2xl border border-[#dceadf] bg-[#f4fbf6] p-5 text-[#0a0a0a]"
      >
        <div className="flex items-center gap-2 text-[#14532d]">
          <CheckCircleIcon size={20} weight="fill" aria-hidden="true" />
          <span className="text-[14px] font-semibold">{t.successTitle}</span>
        </div>
        <p className="m-0 text-[13.5px] leading-[1.5] text-[#2b3c31]">
          {locale === "en" ? submitted.message : t.successMessage}
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(null)
            form.reset()
          }}
          className="mt-1 text-[12.5px] font-medium text-[#14532d] underline underline-offset-4 hover:text-[#0a0a0a]"
        >
          {t.submitAnother}
        </button>
      </div>
    )
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-email`} className={labelClass}>
          {t.emailLabel}
        </label>
        <input
          id={`${idPrefix}-email`}
          type="email"
          autoComplete="email"
          placeholder={t.emailPlaceholder}
          aria-invalid={!!form.formState.errors.work_email}
          className={inputClass}
          {...form.register("work_email")}
        />
        {form.formState.errors.work_email ? (
          <span className="text-[11.5px] text-[#cd3c14]">
            {form.formState.errors.work_email.message}
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-company`} className={labelClass}>
          {t.companyLabel}
        </label>
        <input
          id={`${idPrefix}-company`}
          type="text"
          autoComplete="organization"
          placeholder={t.companyPlaceholder}
          aria-invalid={!!form.formState.errors.company_name}
          className={inputClass}
          {...form.register("company_name")}
        />
        {form.formState.errors.company_name ? (
          <span className="text-[11.5px] text-[#cd3c14]">
            {form.formState.errors.company_name.message}
          </span>
        ) : null}
      </div>

      {submitError ? (
        <p
          role="alert"
          className="m-0 rounded-xl border border-[#f5d0c5] bg-[#fdf2ee] px-3 py-2.5 text-[12.5px] leading-[1.45] text-[#9b2c0d]"
        >
          {submitError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-1 inline-flex h-11 w-full items-center justify-center rounded-full bg-[#0a0a0a] px-6 text-[14px] font-medium text-[#ffffff] transition hover:bg-[#222222] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? t.submitting : t.submit}
      </button>

      <p className="m-0 text-[11.5px] leading-[1.45] text-[#8a8a85]">
        {t.helperNote}
      </p>
    </form>
  )
}
