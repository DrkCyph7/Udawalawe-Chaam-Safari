'use client'

const BULB_COLORS = [
  '#d1a05d', // brand bronze/gold
  '#f2eee5', // warm cream
  '#c45c48', // muted berry
  '#e8c88a', // warm amber
  '#668b55', // forest sage
]

const BULB_COUNT = 22

export default function FestiveLights() {
  return (
    <div
      aria-hidden="true"
      className="seasonal-lights pointer-events-none fixed inset-x-0 top-0 z-[51] h-5 overflow-hidden"
    >
      <svg
        viewBox="0 0 1200 24"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        {/* Subtle dark-green/bronze garland wire */}
        <path
          d="M0,2 Q150,10 300,2 T600,2 T900,2 T1200,2"
          fill="none"
          stroke="rgba(209, 160, 93, 0.32)"
          strokeWidth="1.2"
        />
        {Array.from({ length: BULB_COUNT }).map((_, i) => {
          const x = 28 + i * (1144 / (BULB_COUNT - 1))
          const waveY = i % 2 === 0 ? 5 : 8
          const color = BULB_COLORS[i % BULB_COLORS.length]
          const delay = `${(i % 5) * 0.45}s`
          const duration = `${2.2 + (i % 3) * 0.6}s`

          return (
            <g key={i} transform={`translate(${x}, ${waveY})`}>
              <rect
                x="-1.5"
                y="-3"
                width="3"
                height="3.5"
                rx="0.6"
                fill="#17231d"
                stroke="rgba(209, 160, 93, 0.45)"
                strokeWidth="0.5"
              />
              <ellipse
                cx="0"
                cy="4"
                rx="3.1"
                ry="4.5"
                fill={color}
                className="seasonal-bulb"
                style={{
                  animationDelay: delay,
                  animationDuration: duration,
                }}
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
