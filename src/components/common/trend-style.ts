import {
  ChartLineUpIcon,
  CrownIcon,
  FireIcon,
  GavelIcon,
  RobotIcon,
  ScissorsIcon,
  ShieldWarningIcon,
  SnowflakeIcon,
  ThermometerSimpleIcon,
  UserMinusIcon,
  UserPlusIcon,
  WarningIcon,
  type Icon,
} from "@phosphor-icons/react"

import type { Strength, TrendKind } from "@/api/generated/model"

export const trendIcons: Record<TrendKind, Icon> = {
  hiring: UserPlusIcon,
  layoffs: UserMinusIcon,
  cost_cutting: ScissorsIcon,
  cyber_incident: ShieldWarningIcon,
  leadership_change: CrownIcon,
  growth: ChartLineUpIcon,
  ai_automation: RobotIcon,
  compliance: GavelIcon,
  distress: WarningIcon,
}

export const temperatureIcons: Record<Strength, Icon> = {
  weak: SnowflakeIcon,
  moderate: ThermometerSimpleIcon,
  strong: FireIcon,
}

/** Surface of a chip by temperature: hot orange, medium yellow, cold blue. */
export const temperatureTones: Record<Strength, string> = {
  strong: "border-primary/50 bg-primary-surface",
  moderate: "border-warning-border bg-warning-surface",
  weak: "border-tier-cold/50 bg-tier-cold-surface",
}

/** Icon colour by temperature, readable on the chip surfaces above. */
export const temperatureInk: Record<Strength, string> = {
  strong: "text-link-hover",
  moderate: "text-warning-strong",
  weak: "text-tier-cold",
}
