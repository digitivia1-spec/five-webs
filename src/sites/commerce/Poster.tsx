/**
 * Fallback for no-WebGL / low-tier devices. Not a placeholder: the same object,
 * drawn as a hard-edged axonometric plate. It has to look chosen.
 */
export default function Poster() {
  const holes: JSX.Element[] = []
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 7; c++) {
      const x = 92 + c * 15.5 + (r % 2 ? 7.75 : 0)
      const y = 118 + r * 13.4 + (c * 15.5) * 0.34
      const nx = Math.abs(c - 3.2) / 3.6
      const ny = Math.abs(r - 7) / 7.6
      if (Math.pow(nx, 5) + Math.pow(ny, 5) > 1) continue
      holes.push(<circle key={`${r}-${c}`} cx={x} cy={y} r="2.5" fill="#0b0a09" opacity="0.85" />)
    }
  }

  return (
    <div className="grid h-full w-full place-items-center bg-[#0a0908]">
      <svg viewBox="0 0 390 620" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="glow" cx="42%" cy="34%" r="62%">
            <stop offset="0" stopColor="#2b2721" />
            <stop offset="1" stopColor="#0a0908" />
          </radialGradient>
          <linearGradient id="front" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#221f1a" />
            <stop offset="1" stopColor="#15130f" />
          </linearGradient>
          <linearGradient id="side" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#9c968d" />
            <stop offset="0.45" stopColor="#cfc9bf" />
            <stop offset="1" stopColor="#6d6860" />
          </linearGradient>
          <linearGradient id="top" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e4ded4" />
            <stop offset="1" stopColor="#8d8781" />
          </linearGradient>
        </defs>

        <rect width="390" height="620" fill="url(#glow)" />

        {/* body */}
        <polygon points="84,110 236,162 236,470 84,418" fill="url(#front)" />
        <polygon points="236,162 300,132 300,440 236,470" fill="url(#side)" />
        <polygon points="84,110 148,80 300,132 236,162" fill="url(#top)" />

        {holes}

        {/* level wheel on the flank */}
        <ellipse cx="268" cy="252" rx="12" ry="26" fill="#8f8a82" />
        <ellipse cx="268" cy="252" rx="6" ry="14" fill="#5f5a53" />

        {/* indicator */}
        <circle cx="120" cy="392" r="4" fill="#ff4a1c" />

        {/* seam */}
        <polyline points="84,352 236,404 300,374" fill="none" stroke="#000" opacity="0.5" strokeWidth="1.5" />

        <text
          x="24"
          y="596"
          fill="#efe9e1"
          opacity="0.35"
          fontFamily="'JetBrains Mono', monospace"
          fontSize="10"
          letterSpacing="3"
        >
          MONOLITH 01 — STILL VIEW
        </text>
      </svg>
    </div>
  )
}
