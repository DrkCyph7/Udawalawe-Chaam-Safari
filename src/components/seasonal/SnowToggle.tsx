'use client'

interface SnowToggleProps {
  snowEnabled: boolean
  onToggle: () => void
}

export default function SnowToggle({ snowEnabled, onToggle }: SnowToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={snowEnabled}
      aria-label={snowEnabled ? 'Turn snow effect off' : 'Turn snow effect on'}
      className="fixed bottom-[56px] left-3 z-[45] inline-flex items-center gap-1.5 rounded-full border border-[#d1a05d]/40 bg-[#17231d]/90 px-3 py-1.5 text-[11px] font-medium tracking-wide text-[#f2eee5] shadow-md backdrop-blur-md transition-colors hover:border-[#d1a05d] hover:bg-[#1f392b] md:bottom-4 md:left-4"
    >
      <span aria-hidden="true" className={snowEnabled ? 'text-[#e8c88a]' : 'opacity-50'}>
        ❄
      </span>
      <span>Snow {snowEnabled ? 'on' : 'off'}</span>
    </button>
  )
}
