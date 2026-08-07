/**
 * Fallback for no-WebGL / low-tier devices. The same object, drawn flat and
 * deliberately: a hard-edged front elevation, the way it would appear on the
 * box, not a placeholder where the render should have been.
 */
export default function Poster() {
  return (
    <div className="grid h-full w-full place-items-center bg-[#0a0908]">
      <svg viewBox="0 0 390 620" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="hp-glow" cx="50%" cy="34%" r="66%">
            <stop offset="0" stopColor="#2b2721" />
            <stop offset="1" stopColor="#0a0908" />
          </radialGradient>
          <linearGradient id="hp-cup" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3a352f" />
            <stop offset="1" stopColor="#1b1815" />
          </linearGradient>
          <linearGradient id="hp-metal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ded7cb" />
            <stop offset="0.55" stopColor="#9a948a" />
            <stop offset="1" stopColor="#5f5a53" />
          </linearGradient>
        </defs>

        <rect width="390" height="620" fill="url(#hp-glow)" />

        {/* band */}
        <path
          d="M96 330 C96 180 140 128 195 128 C250 128 294 180 294 330"
          fill="none"
          stroke="url(#hp-metal)"
          strokeWidth="13"
          strokeLinecap="round"
        />
        <path
          d="M133 158 C155 136 235 136 257 158"
          fill="none"
          stroke="#16130f"
          strokeWidth="24"
          strokeLinecap="round"
        />

        {/* cups */}
        {[96, 294].map((cx) => (
          <g key={cx}>
            <ellipse cx={cx} cy="356" rx="46" ry="58" fill="url(#hp-cup)" />
            <ellipse cx={cx} cy="356" rx="46" ry="58" fill="none" stroke="#8b857b" strokeWidth="2" />
            <ellipse cx={cx} cy="356" rx="22" ry="27" fill="url(#hp-metal)" />
            <ellipse cx={cx} cy="356" rx="24" ry="29" fill="none" stroke="#ff4a1c" strokeWidth="2.5" />
            <circle cx={cx + 12} cy="356" r="2.6" fill="#0d0c0b" />
          </g>
        ))}

        {/* cable */}
        <path
          d="M96 414 C90 452 104 470 92 508"
          fill="none"
          stroke="#1a1815"
          strokeWidth="5"
          strokeLinecap="round"
        />

        <text
          x="24"
          y="596"
          fill="#efe9e1"
          opacity="0.35"
          fontFamily="'JetBrains Mono', monospace"
          fontSize="10"
          letterSpacing="3"
        >
          HEADPHONES 01 — STILL VIEW
        </text>
      </svg>
    </div>
  )
}
