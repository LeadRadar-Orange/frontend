import { cn } from "cn"
import { useId, type ReactNode } from "react"
import { Controller, useWatch, type UseFormReturn } from "react-hook-form"

import { SignalCategory } from "@/api/generated/model"
import {
  Field,
  FieldError,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  copy,
  polarityCopy,
  weightNames,
  weightOrder,
  windowOptions,
} from "@/features/settings/questions/copy"
import { SourceToggles } from "@/features/settings/questions/components/source-toggles"
import type { QuestionFormValues } from "@/features/settings/questions/lib/question-form"
import { TemperatureBadge } from "@/components/common/trends"
import { Button } from "@/components/ui/button"
import { useLabels } from "@/hooks/use-labels"
import { useTemperatureGuides } from "@/hooks/use-temperature-guides"
import { temperatureOrder } from "@/lib/labels"

const labelClass = "text-[13px] font-semibold text-black"
const optionClass = "h-10 flex-1 rounded-sm text-[13px]"

/** A labelled field; controls without a single input are named by the title instead of a <label>. */
function Block({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor?: string
  children: ReactNode
}) {
  const titleId = useId()
  return (
    <Field aria-labelledby={htmlFor ? undefined : titleId} className="min-w-0">
      {htmlFor ? (
        <FieldLabel htmlFor={htmlFor} className={labelClass}>
          {label}
        </FieldLabel>
      ) : (
        <FieldTitle id={titleId} className={labelClass}>
          {label}
        </FieldTitle>
      )}
      {children}
    </Field>
  )
}

function windowItems(current: number) {
  const known = windowOptions.some((option) => option.value === current)
  return known
    ? windowOptions
    : [...windowOptions, { value: current, label: `${current} days` }].sort(
        (a, b) => a.value - b.value
      )
}

/** Cold / Medium / Hot rules for this question; empty uses the category default shown as placeholder. */
function TemperatureFields({
  form,
  disabled,
}: {
  form: UseFormReturn<QuestionFormValues>
  disabled: boolean
}) {
  const label = useLabels()
  const { guideFor } = useTemperatureGuides()
  const category = useWatch({ control: form.control, name: "category" })
  const defaults = guideFor(category)
  const error = form.formState.errors.temperature
  const categoryName = label("categories", category)

  return (
    <Block label={copy.sheet.temperature}>
      <p className="m-0 text-[13px] leading-snug text-muted-foreground">
        {copy.sheet.temperatureHelp(categoryName)}
      </p>
      <div className="flex flex-col gap-2">
        {temperatureOrder.map((level) => (
          <label key={level} className="flex items-start gap-2.5">
            <TemperatureBadge
              strength={level}
              size="md"
              className="mt-2 w-[76px] justify-center"
            />
            <Textarea
              rows={2}
              disabled={disabled}
              aria-label={copy.sheet.temperatureLevels[level]}
              placeholder={defaults[level]}
              className="min-h-0 flex-1 rounded-sm p-2 text-[13px] leading-snug"
              {...form.register(`temperature.${level}`)}
            />
          </label>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3">
        <FieldError errors={[error?.root ?? error]} />
        <Button
          type="button"
          variant="ghost"
          size="xs"
          disabled={disabled}
          onClick={() =>
            form.setValue(
              "temperature",
              { weak: "", moderate: "", strong: "" },
              { shouldDirty: true, shouldValidate: true }
            )
          }
        >
          {copy.sheet.temperatureReset}
        </Button>
      </div>
    </Block>
  )
}

export function QuestionFields({
  form,
  disabled,
}: {
  form: UseFormReturn<QuestionFormValues>
  /** A turned-off question is shown read-only. */
  disabled: boolean
}) {
  const label = useLabels()
  const { control, register, formState } = form
  const textId = useId()
  const categoryId = useId()
  const windowId = useId()
  const categoryItems = Object.values(SignalCategory).map((value) => ({
    value,
    label: label("categories", value),
  }))

  return (
    <>
      <Block label={copy.sheet.text} htmlFor={textId}>
        <Textarea
          id={textId}
          rows={3}
          disabled={disabled}
          aria-invalid={!!formState.errors.text}
          aria-describedby={`${textId}-help`}
          className="rounded-sm p-2.5 text-[15px] leading-[1.45]"
          {...register("text")}
        />
        <span
          id={`${textId}-help`}
          className="text-[13px] text-muted-foreground"
        >
          {copy.sheet.textHelp}
        </span>
        <FieldError errors={[formState.errors.text]} />
      </Block>

      <div className="grid grid-cols-2 gap-3">
        <Block label={copy.sheet.category} htmlFor={categoryId}>
          <Controller
            control={control}
            name="category"
            render={({ field }) => (
              <Select
                items={categoryItems}
                value={field.value}
                disabled={disabled}
                onValueChange={(value) => value && field.onChange(value)}
              >
                <SelectTrigger
                  id={categoryId}
                  className="w-full rounded-sm px-2"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categoryItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Block>

        <Block label={copy.sheet.effect}>
          <Controller
            control={control}
            name="polarity"
            render={({ field }) => (
              <ToggleGroup
                variant="outline"
                spacing={1}
                className="w-full"
                disabled={disabled}
                value={[field.value]}
                onValueChange={([next]) => {
                  if (next === "positive" || next === "negative")
                    field.onChange(next)
                }}
              >
                <ToggleGroupItem
                  value="positive"
                  className={cn(
                    optionClass,
                    "data-pressed:border-positive-strong data-pressed:bg-positive-surface data-pressed:font-bold data-pressed:text-positive-strong"
                  )}
                >
                  {polarityCopy.positive.option}
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="negative"
                  className={cn(
                    optionClass,
                    "data-pressed:border-negative-strong data-pressed:bg-negative-surface data-pressed:font-bold data-pressed:text-negative-strong"
                  )}
                >
                  {polarityCopy.negative.option}
                </ToggleGroupItem>
              </ToggleGroup>
            )}
          />
        </Block>

        <Block label={copy.sheet.importance}>
          <Controller
            control={control}
            name="weight"
            render={({ field }) => (
              <ToggleGroup
                variant="outline"
                spacing={1}
                className="w-full"
                disabled={disabled}
                value={[field.value]}
                onValueChange={([next]) => {
                  const weight = weightOrder.find((item) => item === next)
                  if (weight) field.onChange(weight)
                }}
              >
                {weightOrder.map((weight) => (
                  <ToggleGroupItem
                    key={weight}
                    value={weight}
                    className={optionClass}
                  >
                    {weightNames[weight]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            )}
          />
        </Block>

        <Block label={copy.sheet.window} htmlFor={windowId}>
          <Controller
            control={control}
            name="recency_days"
            render={({ field }) => {
              const items = windowItems(field.value)
              return (
                <Select
                  items={items}
                  value={field.value}
                  disabled={disabled}
                  onValueChange={(value) => value && field.onChange(value)}
                >
                  <SelectTrigger
                    id={windowId}
                    className="w-full rounded-sm px-2"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {items.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )
            }}
          />
        </Block>
      </div>

      <Block label={copy.sheet.sources}>
        <Controller
          control={control}
          name="source_types"
          render={({ field }) => (
            <SourceToggles
              value={field.value}
              disabled={disabled}
              onChange={field.onChange}
            />
          )}
        />
        <FieldError errors={[formState.errors.source_types]} />
      </Block>

      <TemperatureFields form={form} disabled={disabled} />
    </>
  )
}
