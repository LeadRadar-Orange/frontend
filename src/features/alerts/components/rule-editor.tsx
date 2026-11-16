import { CheckIcon } from "@phosphor-icons/react"
import { useQueryClient } from "@tanstack/react-query"
import { useId, useState, type ReactNode } from "react"
import { toast } from "sonner"
import { cn } from "cn"

import { apiPaths, invalidateApi } from "@/api/cache"
import type { AlertRuleInExtra, AlertRuleOutExtra } from "@/api/extra"
import { createAlertRule, updateAlertRule } from "@/api/generated/alerts/alerts"
import { errorMessage } from "@/api/mutator"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { useIcpDefaults } from "@/hooks/use-icp-defaults"
import { useMe } from "@/hooks/use-session"

import { copy } from "../copy"
import {
  formProblems,
  hasIcpFilter,
  ruleBodies,
  suggestedName,
  TOPIC_CARDS,
  type CompanyMode,
  type RuleForm,
  type TopicId,
} from "../lib/rule-form"
import { CompanyPicker } from "./company-picker"
import { IcpScope } from "./icp-scope"
import { RulePreview } from "./rule-preview"

function Step({
  number,
  title,
  hint,
  children,
}: {
  number: number
  title: string
  hint?: string
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-3 border-b border-subtle px-6 py-5">
      <div className="flex flex-col gap-0.5">
        <h3 className="m-0 flex items-center gap-2.5 text-[15px] font-bold">
          <span
            aria-hidden="true"
            className="flex size-6 items-center justify-center rounded-full bg-foreground text-xs text-background"
          >
            {number}
          </span>
          {title}
        </h3>
        {hint ? (
          <p className="m-0 pl-[34px] text-[13px] text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  )
}

/** A big checkable card: title, one sentence, a tick when chosen. */
function CheckCard({
  checked,
  onChange,
  title,
  body,
  children,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  title: string
  body: string
  children?: ReactNode
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 text-left",
        checked
          ? "border-foreground bg-card shadow-[inset_0_0_0_1px_var(--foreground)]"
          : "border-border hover:border-faint"
      )}
    >
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
          checked
            ? "border-primary bg-primary text-black"
            : "border-input bg-white"
        )}
      >
        {checked ? <CheckIcon size={12} weight="bold" /> : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm font-semibold">{title}</span>
        <span className="text-xs leading-snug text-muted-foreground">
          {body}
        </span>
        {children}
      </span>
    </label>
  )
}

/** The auto signal form in a sheet: which companies, tell me when, how to notify. */
export function RuleEditor({
  open,
  onOpenChange,
  initial,
  rule,
  watchedIds,
  companyName,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: RuleForm
  /** The rule being edited; undefined for a new one. */
  rule?: AlertRuleOutExtra
  /** The companies the user watches ("Only companies I watch"). */
  watchedIds: string[]
  companyName: (id: string) => string
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[640px]">
        {open ? (
          <EditorBody
            key={rule?.id ?? "new"}
            initial={initial}
            rule={rule}
            watchedIds={watchedIds}
            companyName={companyName}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

/** Save: update the edited rule with the body of its own kind, create the rest. */
async function save(
  bodies: AlertRuleInExtra[],
  rule: AlertRuleOutExtra | undefined
) {
  const own = rule
    ? bodies.find((body) => body.trigger.kind === rule.trigger.kind)
    : undefined
  const rest = bodies.filter((body) => body !== own)
  await Promise.all([
    ...(rule && own ? [updateAlertRule(rule.id, own)] : []),
    ...rest.map((body) => createAlertRule(body)),
  ])
}

function EditorBody({
  initial,
  rule,
  watchedIds,
  companyName,
  onDone,
}: {
  initial: RuleForm
  rule?: AlertRuleOutExtra
  watchedIds: string[]
  companyName: (id: string) => string
  onDone: () => void
}) {
  const queryClient = useQueryClient()
  const { data: me } = useMe()
  const nameId = useId()
  const jobsId = useId()
  const [form, setForm] = useState<RuleForm>(initial)
  // Until the user types a name, the field shows one that describes the rule (and follows every change).
  const [nameTouched, setNameTouched] = useState(!!rule || !!initial.name)
  const [showProblems, setShowProblems] = useState(false)
  const [pending, setPending] = useState(false)
  // "Companies like my ideal customer" starts from the service's ICP; loaded up front so the switch is instant.
  const icp = useIcpDefaults(form.serviceId)
  const [prefilled, setPrefilled] = useState(false)

  const chooseMode = (companyMode: CompanyMode) => {
    if (companyMode !== "like" || form.companyMode === "like") {
      update({ companyMode })
      return
    }
    const { defaults } = icp
    const fill = !hasIcpFilter(form)
    setPrefilled(
      fill &&
        Boolean(
          defaults.countries.length ||
          defaults.industries.length ||
          defaults.employeesMin != null ||
          defaults.employeesMax != null
        )
    )
    update({
      companyMode,
      newCompanies: true,
      ...(fill
        ? {
            countries: defaults.countries,
            industries: defaults.industries,
            employeesMin: defaults.employeesMin,
            employeesMax: defaults.employeesMax,
          }
        : {}),
    })
  }

  const update = (patch: Partial<RuleForm>) =>
    setForm((current) => ({ ...current, ...patch }))
  const toggleTopic = (id: TopicId, on: boolean) =>
    update({
      topics: on
        ? TOPIC_CARDS.filter(
            (card) => card.id === id || form.topics.includes(card.id)
          ).map((card) => card.id)
        : form.topics.filter((item) => item !== id),
    })

  const named = nameTouched
    ? form
    : { ...form, name: suggestedName(form, companyName) }
  const problems = formProblems(named)
  const bodies = ruleBodies(named, watchedIds)

  const submit = async () => {
    if (problems.length) {
      setShowProblems(true)
      return
    }
    setPending(true)
    try {
      await save(bodies, rule)
      toast.success(
        rule ? copy.editor.saved : copy.editor.created(bodies.length),
        rule ? undefined : { description: copy.editor.createdBody }
      )
      await invalidateApi(queryClient, apiPaths.alerts, apiPaths.leads)
      onDone()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <SheetHeader className="h-auto min-h-[72px] py-4 pr-20">
        <SheetTitle>
          {rule ? copy.editor.editTitle : copy.editor.newTitle}
        </SheetTitle>
        <SheetDescription>{copy.editor.description}</SheetDescription>
      </SheetHeader>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Step number={1} title={copy.editor.whoTitle}>
          <RadioGroup
            aria-label={copy.editor.whoTitle}
            value={form.companyMode}
            onValueChange={(value) => chooseMode(value as CompanyMode)}
            className="gap-2.5"
          >
            {(Object.keys(copy.editor.companyModes) as CompanyMode[]).map(
              (mode) => (
                <label key={mode} className="flex items-start gap-2.5 text-sm">
                  <RadioGroupItem value={mode} className="mt-0.5" />
                  <span className="flex flex-col">
                    {copy.editor.companyModes[mode]}
                    <span className="text-xs text-muted-foreground">
                      {mode === "watched"
                        ? copy.editor.watchedHint(watchedIds.length)
                        : copy.editor.companyModeHints[mode]}
                    </span>
                  </span>
                </label>
              )
            )}
          </RadioGroup>
          {form.companyMode === "specific" ? (
            <CompanyPicker
              selected={form.companyIds}
              onChange={(companyIds) => update({ companyIds })}
            />
          ) : null}
          {form.companyMode === "like" ? (
            <IcpScope
              form={form}
              prefilled={prefilled}
              onChange={(patch) => {
                // Once the user edits the filters, they are no longer "the service's ICP".
                if (!("newCompanies" in patch)) setPrefilled(false)
                update(patch)
              }}
            />
          ) : null}
        </Step>

        <Step
          number={2}
          title={copy.editor.whenTitle}
          hint={copy.editor.whenHint}
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {TOPIC_CARDS.map((card) => (
              <CheckCard
                key={card.id}
                checked={form.topics.includes(card.id)}
                onChange={(on) => toggleTopic(card.id, on)}
                title={card.title}
                body={card.body}
              />
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <CheckCard
              checked={form.becomesHot}
              onChange={(becomesHot) => update({ becomesHot })}
              title={copy.editor.becomesHot}
              body={copy.editor.becomesHotBody}
            />
            <CheckCard
              checked={form.hiringSpike}
              onChange={(hiringSpike) => update({ hiringSpike })}
              title={copy.editor.hiringSpike(form.jobsMin)}
              body={copy.editor.hiringSpikeBody}
            >
              {form.hiringSpike ? (
                <span className="mt-1.5 flex items-center gap-2 text-xs">
                  <label htmlFor={jobsId}>{copy.editor.jobsLabel}</label>
                  <Input
                    id={jobsId}
                    type="number"
                    min={1}
                    value={form.jobsMin}
                    className="h-8 w-20"
                    onClick={(event) => event.stopPropagation()}
                    onChange={(event) =>
                      update({
                        jobsMin: Math.max(
                          0,
                          Math.round(Number(event.target.value))
                        ),
                      })
                    }
                  />
                </span>
              ) : null}
            </CheckCard>
          </div>
          <label className="flex items-center justify-between gap-3 rounded-lg border border-border px-3.5 py-3 text-sm">
            <span className="flex flex-col">
              {copy.editor.strongOnly}
              <span className="text-xs text-muted-foreground">
                {copy.editor.strongOnlyHint}
              </span>
            </span>
            <Switch
              checked={form.strongOnly}
              onCheckedChange={(strongOnly) => update({ strongOnly })}
            />
          </label>
        </Step>

        <Step number={3} title={copy.editor.howTitle}>
          <div className="flex flex-col gap-2.5">
            <label className="flex items-center justify-between gap-3 text-sm">
              <span className="flex flex-col">
                {copy.editor.inapp}
                <span className="text-xs text-muted-foreground">
                  {copy.editor.inappHint}
                </span>
              </span>
              <Switch checked disabled aria-label={copy.editor.inapp} />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span className="flex flex-col">
                {copy.editor.email}
                <span className="text-xs text-muted-foreground">
                  {copy.editor.emailHint(
                    me?.email ?? "you",
                    form.companyMode === "like" && form.newCompanies
                  )}
                </span>
              </span>
              <Switch
                checked={form.email}
                onCheckedChange={(email) => update({ email })}
              />
            </label>
          </div>
        </Step>

        <div className="flex flex-col gap-1.5 border-b border-subtle px-6 py-5">
          <label htmlFor={nameId} className="text-sm font-semibold">
            {copy.editor.name}
          </label>
          <Input
            id={nameId}
            value={named.name}
            maxLength={255}
            onChange={(event) => {
              setNameTouched(true)
              update({ name: event.target.value })
            }}
          />
          <span className="text-xs text-muted-foreground">
            {copy.editor.nameHint}
          </span>
        </div>

        <div className="px-6 py-5">
          <RulePreview bodies={bodies} valid={!problems.length} />
        </div>
      </div>
      <SheetFooter className="flex-col items-stretch gap-3">
        {showProblems && problems.length ? (
          <ul
            role="alert"
            className="m-0 flex list-disc flex-col gap-1 pl-5 text-[13px] text-negative-strong"
          >
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        ) : null}
        <div className="flex items-center justify-end gap-2">
          {bodies.length > 1 && !rule ? (
            <span className="mr-auto text-xs text-muted-foreground">
              {copy.editor.savesSeveral(bodies.length)}
            </span>
          ) : null}
          <Button type="button" variant="outline" onClick={onDone}>
            {copy.editor.cancel}
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? copy.editor.saving : copy.editor.save}
          </Button>
        </div>
      </SheetFooter>
    </form>
  )
}
