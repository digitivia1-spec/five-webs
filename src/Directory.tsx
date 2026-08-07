import { Link } from 'react-router-dom'

const SITES = [
  { n: '01', to: '/commerce', name: 'Monolith', kind: 'E-commerce', ready: true },
  { n: '02', to: '/clinic', name: 'Marra', kind: 'Clinic', ready: false },
  { n: '03', to: '/estate', name: 'Section', kind: 'Real estate', ready: false },
  { n: '04', to: '/restaurant', name: 'Tanoor', kind: 'Restaurant', ready: false },
  { n: '05', to: '/automotive', name: 'Torque', kind: 'Automotive', ready: false },
]

export default function Directory() {
  return (
    <main
      className="min-h-[100dvh] bg-[#0a0908] px-5 pb-[calc(2rem+var(--safe-b))] pt-[calc(3.5rem+var(--safe-t))]"
      style={{ paddingLeft: 'calc(1.25rem + var(--safe-l))', paddingRight: 'calc(1.25rem + var(--safe-r))' }}
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.34em] text-white/35">
        Index — five
      </p>
      <h1 className="mt-6 font-display text-[13vw] leading-[0.86] tracking-[-0.03em] text-[#efe9e1] sm:text-[64px]">
        Five sites,
        <br />
        one repo.
      </h1>

      <ul className="mt-12 border-t border-white/10">
        {SITES.map((s) => (
          <li key={s.n} className="border-b border-white/10">
            {s.ready ? (
              <Link
                to={s.to}
                className="flex min-h-[64px] items-baseline gap-4 py-4 active:bg-white/5"
              >
                <span className="font-mono text-[11px] text-[#ff4a1c]">{s.n}</span>
                <span className="font-display text-2xl tracking-tight">{s.name}</span>
                <span className="ms-auto font-mono text-[11px] uppercase tracking-widest text-white/40">
                  {s.kind}
                </span>
              </Link>
            ) : (
              <div className="flex min-h-[64px] items-baseline gap-4 py-4 opacity-35">
                <span className="font-mono text-[11px] text-white/50">{s.n}</span>
                <span className="font-display text-2xl tracking-tight">{s.name}</span>
                <span className="ms-auto font-mono text-[11px] uppercase tracking-widest text-white/40">
                  soon
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </main>
  )
}
