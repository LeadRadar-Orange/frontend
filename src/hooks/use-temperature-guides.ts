import { useCallback, useMemo } from "react"

import { useGetTemperatureDefaults } from "@/api/generated/meta/meta"
import type { Strength } from "@/api/generated/model"
import { temperatureHelp } from "@/lib/labels"

export type TemperatureGuideText = Record<Strength, string>

/**
 * What cold, medium and hot mean for a signal category (GET /meta/temperature), e.g. hiring: an internship
 * is cold, ten openings are hot. A question can carry its own guide, which wins.
 */
export function useTemperatureGuides() {
  const defaults = useGetTemperatureDefaults({
    query: { staleTime: Infinity, gcTime: Infinity },
  })
  const byCategory = useMemo(
    () =>
      new Map<string, TemperatureGuideText>(
        (defaults.data ?? []).map((item) => [
          item.category,
          { weak: item.weak, moderate: item.moderate, strong: item.strong },
        ])
      ),
    [defaults.data]
  )
  const guideFor = useCallback(
    (
      category: string | null | undefined,
      own?: TemperatureGuideText | null
    ): TemperatureGuideText =>
      own ??
      (category ? byCategory.get(category) : undefined) ??
      temperatureHelp,
    [byCategory]
  )
  return {
    guideFor,
    categories: (defaults.data ?? []).map((item) => item.category),
    isLoading: defaults.isLoading,
  }
}
