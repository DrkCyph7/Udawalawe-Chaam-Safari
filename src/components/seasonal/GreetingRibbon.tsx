'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

const STORAGE_KEY = 'udawalawe_seasonal_banner_dismissed'

export default function GreetingRibbon() {
  const [dismissed, setDismissed] = useState(true)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      setDismissed(saved === 'true')
    } catch {
      setDismissed(false)
    }
  }, [])

  const handleDismiss = () => {
    setDismissed(true)
    try {
      window.localStorage.setItem(STORAGE_KEY, 'true')
    } catch {
      // Ignore storage quota/privacy errors
    }
  }

  if (dismissed) return null

  return (
    <div
      role="region"
      aria-label="Seasonal greeting"
      className="pointer-events-none fixed inset-x-0 top-[68px] z-[45] flex justify-center px-3 sm:top-[74px]"
    >
      <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-[#d1a05d]/40 bg-[#17231d]/92 px-3.5 py-1.5 text-[11px] tracking-wide text-[#f2eee5] shadow-lg backdrop-blur-md sm:text-xs">
        <span>Season&apos;s Greetings from Chaam Safari &amp; Tours 🐘🎄</span>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss seasonal greeting"
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[#d1a05d] transition-colors hover:bg-white/10 hover:text-[#f2eee5]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
