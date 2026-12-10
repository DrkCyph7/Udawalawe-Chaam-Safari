'use client'

export default function SantaHat() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 30"
      className="pointer-events-none absolute -top-3.5 -left-3 h-6 w-7 -rotate-12 drop-shadow-sm"
    >
      {/* Hat body */}
      <path
        d="M6 20 C8 9, 16 4, 27 7 C23 11, 21 15, 22 20 Z"
        fill="#b83b2e"
      />
      {/* Subtle shading */}
      <path
        d="M15 7 C20 6, 24 7, 27 7 C23 11, 21 15, 22 20 L17 20 C16 14, 15 10, 15 7 Z"
        fill="#962d22"
        opacity="0.45"
      />
      {/* Fur trim */}
      <rect x="4" y="18.5" width="20" height="5.5" rx="2.75" fill="#f2eee5" />
      {/* Pom-pom */}
      <circle cx="29" cy="8.5" r="3.4" fill="#f2eee5" />
    </svg>
  )
}
