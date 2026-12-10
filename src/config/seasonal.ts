export type SeasonalMode = 'auto' | 'on' | 'off'
export type SeasonalTheme = 'christmas' | 'newyear' | 'vesak'
export type SeasonalIntensity = 'low' | 'medium' | 'high'

export interface SeasonalDateRange {
  /** 1-indexed month (1 = January, 12 = December) */
  startMonth: number
  /** 1-indexed day of month */
  startDay: number
  /** 1-indexed month (1 = January, 12 = December) */
  endMonth: number
  /** 1-indexed day of month */
  endDay: number
}

export interface SeasonalEffectsConfig {
  snow: boolean
  lights: boolean
  hatOnLogo: boolean
  greetingBanner: boolean
  sparkles: boolean
  footerNote: boolean
}

export interface SeasonalConfig {
  /** Master developer switch */
  enabled: boolean
  /** 'auto' = active within dateRange, 'on' = forced on, 'off' = forced off */
  mode: SeasonalMode
  /** Active seasonal theme identifier */
  theme: SeasonalTheme
  /** Date window used when mode === 'auto' (inclusive) */
  dateRange: SeasonalDateRange
  /** Per-effect feature flags */
  effects: SeasonalEffectsConfig
  /** Visual density for particle/animation effects */
  intensity: SeasonalIntensity
}

// To disable after December, set enabled: false or mode: 'off' (or set NEXT_PUBLIC_SEASONAL_MODE=off).
export const seasonalConfig: SeasonalConfig = {
  enabled: true,
  mode: 'auto',
  theme: 'christmas',
  dateRange: {
    startMonth: 12,
    startDay: 1,
    endMonth: 1,
    endDay: 6,
  },
  effects: {
    snow: true,
    lights: true,
    hatOnLogo: true,
    greetingBanner: true,
    sparkles: true,
    footerNote: true,
  },
  intensity: 'medium',
}

/**
 * Resolves the effective seasonal mode, giving `NEXT_PUBLIC_SEASONAL_MODE`
 * precedence over `seasonalConfig.mode`.
 */
export function getEffectiveSeasonalMode(): SeasonalMode {
  const envMode = process.env.NEXT_PUBLIC_SEASONAL_MODE?.toLowerCase().trim()
  if (envMode === 'on' || envMode === 'off' || envMode === 'auto') {
    return envMode
  }
  return seasonalConfig.mode
}

/**
 * Checks whether a given date falls within the configured seasonal window
 * (handles year-wrapping ranges such as Dec 1 -> Jan 6).
 */
export function isDateInSeasonalRange(
  date: Date,
  range: SeasonalDateRange = seasonalConfig.dateRange
): boolean {
  const month = date.getMonth() + 1
  const day = date.getDate()
  const current = month * 100 + day
  const start = range.startMonth * 100 + range.startDay
  const end = range.endMonth * 100 + range.endDay

  if (start <= end) {
    return current >= start && current <= end
  }
  // Wraps across year boundary (e.g., Dec 1 [1201] -> Jan 6 [106])
  return current >= start || current <= end
}

/**
 * Hydration-safe check for whether the seasonal theme should be active.
 * Pass an explicit `referenceDate` on the client after mount (e.g. inside `useEffect`)
 * so SSR and initial client render never disagree due to timezone or build-time caching.
 */
export function isSeasonalActive(referenceDate?: Date): boolean {
  if (!seasonalConfig.enabled) {
    return false
  }

  const mode = getEffectiveSeasonalMode()
  if (mode === 'off') {
    return false
  }
  if (mode === 'on') {
    return true
  }

  if (!referenceDate) {
    return false
  }

  return isDateInSeasonalRange(referenceDate, seasonalConfig.dateRange)
}
