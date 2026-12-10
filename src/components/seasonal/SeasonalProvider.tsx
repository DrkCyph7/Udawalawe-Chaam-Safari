'use client'

import dynamic from 'next/dynamic'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  isSeasonalActive,
  seasonalConfig,
  type SeasonalEffectsConfig,
  type SeasonalTheme,
} from '@/src/config/seasonal'

const SnowCanvas = dynamic(() => import('./SnowCanvas'), { ssr: false })
const FestiveLights = dynamic(() => import('./FestiveLights'), { ssr: false })
const GreetingRibbon = dynamic(() => import('./GreetingRibbon'), { ssr: false })
const SnowToggle = dynamic(() => import('./SnowToggle'), { ssr: false })
const SantaHat = dynamic(() => import('./SantaHat'), { ssr: false })

const SNOW_STORAGE_KEY = 'udawalawe_seasonal_snow_enabled'

interface SeasonalContextValue {
  isActive: boolean
  theme: SeasonalTheme
  snowEnabled: boolean
  toggleSnow: () => void
  effects: SeasonalEffectsConfig
}

const DEFAULT_CONTEXT: SeasonalContextValue = {
  isActive: false,
  theme: seasonalConfig.theme,
  snowEnabled: false,
  toggleSnow: () => {},
  effects: seasonalConfig.effects,
}

const SeasonalContext = createContext<SeasonalContextValue>(DEFAULT_CONTEXT)

export function useSeasonal(): SeasonalContextValue {
  return useContext(SeasonalContext)
}

export function SeasonalLogoHat() {
  const { isActive, effects } = useSeasonal()
  if (!isActive || !effects.hatOnLogo) return null
  return <SantaHat />
}

export function SeasonalFooterNote() {
  const { isActive, effects } = useSeasonal()
  if (!isActive || !effects.footerNote) return null
  return (
    <p className="seasonal-footer-note">
      Season&apos;s greetings &amp; safe travels ✨
    </p>
  )
}

export default function SeasonalProvider({ children }: { children?: ReactNode }) {
  const [isActive, setIsActive] = useState(false)
  const [snowEnabled, setSnowEnabled] = useState(true)
  const [snowReady, setSnowReady] = useState(false)

  useEffect(() => {
    const active = isSeasonalActive(new Date())
    if (!active) return

    setIsActive(true)

    try {
      const storedSnow = window.localStorage.getItem(SNOW_STORAGE_KEY)
      if (storedSnow === 'false') {
        setSnowEnabled(false)
      }
    } catch {
      // Ignore storage errors
    }

    const root = document.documentElement
    root.setAttribute('data-seasonal', seasonalConfig.theme)
    if (seasonalConfig.effects.sparkles) {
      root.setAttribute('data-seasonal-sparkles', 'true')
    }
    if (seasonalConfig.effects.snow) {
      root.setAttribute('data-seasonal-snow-edges', 'true')
    }

    let cancelled = false
    const markSnowReady = () => {
      if (!cancelled) setSnowReady(true)
    }

    let idleId: number | undefined
    let timeoutId: ReturnType<typeof setTimeout> | undefined

    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(markSnowReady, { timeout: 1500 })
    } else {
      timeoutId = setTimeout(markSnowReady, 1000)
    }

    const interactionEvents = ['pointerdown', 'keydown', 'scroll'] as const
    const onFirstInteraction = () => {
      markSnowReady()
      for (const evt of interactionEvents) {
        window.removeEventListener(evt, onFirstInteraction)
      }
    }
    for (const evt of interactionEvents) {
      window.addEventListener(evt, onFirstInteraction, { once: true, passive: true })
    }

    return () => {
      cancelled = true
      if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId)
      }
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId)
      }
      for (const evt of interactionEvents) {
        window.removeEventListener(evt, onFirstInteraction)
      }
      root.removeAttribute('data-seasonal')
      root.removeAttribute('data-seasonal-sparkles')
      root.removeAttribute('data-seasonal-snow-edges')
    }
  }, [])

  const toggleSnow = useCallback(() => {
    setSnowEnabled((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(SNOW_STORAGE_KEY, String(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [])

  const contextValue = useMemo<SeasonalContextValue>(
    () => ({
      isActive,
      theme: seasonalConfig.theme,
      snowEnabled,
      toggleSnow,
      effects: seasonalConfig.effects,
    }),
    [isActive, snowEnabled, toggleSnow]
  )

  return (
    <SeasonalContext.Provider value={contextValue}>
      {children}
      {isActive && (
        <>
          {seasonalConfig.effects.lights && <FestiveLights />}
          {seasonalConfig.effects.greetingBanner && <GreetingRibbon />}
          {seasonalConfig.effects.snow && snowReady && snowEnabled && (
            <SnowCanvas intensity={seasonalConfig.intensity} />
          )}
          {seasonalConfig.effects.snow && (
            <SnowToggle snowEnabled={snowEnabled} onToggle={toggleSnow} />
          )}
        </>
      )}
    </SeasonalContext.Provider>
  )
}
