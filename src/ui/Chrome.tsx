import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { isTouch, prefersReducedMotion } from '../lib/device'
import type { FooterCol, NavItem, Theme } from './theme'

/* ------------------------------------------------------------------ header */

export function Header({
  t,
  brand,
  nav,
  ease,
  right,
  onOpenChange,
}: {
  t: Theme
  brand: React.ReactNode
  nav: NavItem[]
  ease: string
  right?: React.ReactNode
  onOpenChange?: (open: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(() => {
    onOpenChange?.(open)
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', esc)
    }
  }, [open, onOpenChange])

  useLayoutEffect(() => {
    const el = panel.current
    if (!el) return
    if (prefersReducedMotion()) {
      gsap.set(el, { autoAlpha: open ? 1 : 0 })
      return
    }
    if (open) {
      gsap.set(el, { autoAlpha: 1 })
      gsap.fromTo(
        el,
        { clipPath: 'inset(0% 0% 100% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease },
      )
      gsap.fromTo(
        el.querySelectorAll('[data-menu-row]'),
        { yPercent: 120, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.75, ease, stagger: 0.055, delay: 0.12 },
      )
    } else {
      gsap.to(el, {
        clipPath: 'inset(0% 0% 100% 0%)',
        duration: 0.45,
        ease,
        onComplete: () => gsap.set(el, { autoAlpha: 0 }),
      })
    }
  }, [open, ease])

  return (
    <>
      <header
        className="fixed inset-x-0 top-0 z-[60] flex items-center justify-between px-5 pb-6 pt-[calc(0.85rem+var(--safe-t))]"
        style={{
          paddingInlineStart: 'calc(1.25rem + var(--safe-l))',
          paddingInlineEnd: 'calc(1.25rem + var(--safe-r))',
          background: open
            ? 'transparent'
            : `linear-gradient(180deg, ${t.bg} 0%, ${t.bg} 44%, transparent 100%)`,
        }}
      >
        <Link
          to="/"
          className="-m-3 flex min-h-[44px] items-center p-3"
          style={{ color: open ? t.bg : t.ink }}
        >
          {brand}
        </Link>

        <div className="flex items-center gap-1">
          {right}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
            className="group relative -me-2 grid h-11 w-11 place-items-center"
            style={{ color: open ? t.bg : t.ink }}
          >
            <span className="relative block h-[11px] w-[22px]">
              <span
                className="absolute inset-x-0 block h-[1.5px] transition-transform duration-300"
                style={{
                  background: 'currentColor',
                  top: 0,
                  transform: open ? 'translateY(5px) rotate(45deg)' : 'none',
                }}
              />
              <span
                className="absolute inset-x-0 block h-[1.5px] transition-transform duration-300"
                style={{
                  background: 'currentColor',
                  bottom: 0,
                  transform: open ? 'translateY(-4.5px) rotate(-45deg)' : 'none',
                }}
              />
            </span>
          </button>
        </div>
      </header>

      <div
        id={id}
        ref={panel}
        className="fixed inset-0 z-[55] flex flex-col justify-end px-5 pb-[calc(2rem+var(--safe-b))] pt-[calc(6rem+var(--safe-t))] opacity-0"
        style={{ background: t.accent, color: t.accentInk, visibility: 'hidden' }}
      >
        <nav className="mt-auto">
          {nav.map((n, i) => (
            <div key={n.label} className="overflow-hidden border-b" style={{ borderColor: `${t.accentInk}22` }}>
              <a
                data-menu-row
                href={n.href}
                onClick={() => setOpen(false)}
                className="flex min-h-[64px] items-baseline gap-3 py-2"
              >
                <span
                  className="text-[11px] tabular-nums"
                  style={{ fontFamily: t.mono, opacity: 0.5 }}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span
                  className="min-w-0 flex-1 pb-[0.12em] text-[9.4vw] leading-[1.14] tracking-[-0.03em] sm:text-[40px]"
                  style={{ fontFamily: t.display, textTransform: t.caps ? 'uppercase' : 'none' }}
                >
                  {n.label}
                </span>
                {n.meta && (
                  <span
                    className="shrink-0 whitespace-nowrap ps-2 text-[10px] uppercase tracking-[0.16em]"
                    style={{ fontFamily: t.mono, opacity: 0.55 }}
                  >
                    {n.meta}
                  </span>
                )}
              </a>
            </div>
          ))}
        </nav>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ footer */

export function Footer({
  t,
  wordmark,
  cols,
  blurb,
  legal,
  socials,
  newsletterLabel = 'Get the occasional email',
  newsletterCta = 'Join',
  extra,
}: {
  extra?: React.ReactNode
  t: Theme
  wordmark: string
  cols: FooterCol[]
  blurb: string
  legal: string[]
  socials: string[]
  newsletterLabel?: string
  newsletterCta?: string
}) {
  const [sent, setSent] = useState(false)
  const [email, setEmail] = useState('')
  const valid = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)

  return (
    <footer
      className="relative z-40 px-5 pb-[calc(2rem+var(--safe-b))] pt-14"
      style={{
        background: t.bg,
        color: t.ink,
        borderTop: `1px solid ${t.line}`,
        paddingInlineStart: 'calc(1.25rem + var(--safe-l))',
        paddingInlineEnd: 'calc(1.25rem + var(--safe-r))',
      }}
    >
      <p className="max-w-[34ch] text-[15px] leading-[1.6]" style={{ opacity: 0.65 }}>
        {blurb}
      </p>

      <form
        className="mt-7"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) setSent(true)
        }}
      >
        <label
          htmlFor="nl"
          className="block text-[10px] uppercase tracking-[0.24em]"
          style={{ fontFamily: t.mono, opacity: 0.5 }}
        >
          {newsletterLabel}
        </label>
        {sent ? (
          <p className="mt-3 min-h-[52px] py-3 text-[15px]" style={{ color: t.accent }}>
            Done. Check your inbox for one confirmation, then nothing for weeks.
          </p>
        ) : (
          <div className="mt-2 flex items-stretch" style={{ borderBottom: `1px solid ${t.line}` }}>
            <input
              id="nl"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[52px] w-full bg-transparent text-[16px] outline-none"
              style={{ color: t.ink }}
            />
            <button
              type="submit"
              disabled={!valid}
              className="min-h-[52px] whitespace-nowrap px-4 text-[13px] uppercase tracking-[0.16em] transition-opacity"
              style={{ fontFamily: t.mono, color: t.accent, opacity: valid ? 1 : 0.35 }}
            >
              {newsletterCta}
            </button>
          </div>
        )}
      </form>

      <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8">
        {cols.map((c) => (
          <div key={c.title}>
            <p
              className="text-[10px] uppercase tracking-[0.24em]"
              style={{ fontFamily: t.mono, opacity: 0.45 }}
            >
              {c.title}
            </p>
            <ul className="mt-3 space-y-0.5">
              {c.items.map((it) => (
                <li key={it}>
                  <a
                    href="#"
                    className="inline-flex min-h-[36px] items-center text-[14px] transition-opacity hover:opacity-60"
                    style={{ opacity: 0.85 }}
                  >
                    {it}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <ul className="mt-10 flex flex-wrap gap-x-5 gap-y-1">
        {socials.map((s) => (
          <li key={s}>
            <a
              href="#"
              className="inline-flex min-h-[40px] items-center text-[11px] uppercase tracking-[0.2em] transition-opacity hover:opacity-60"
              style={{ fontFamily: t.mono, opacity: 0.6 }}
            >
              {s}
            </a>
          </li>
        ))}
      </ul>

      <p
        aria-hidden
        className="mt-8 select-none leading-[0.82] tracking-[-0.045em]"
        style={{
          fontFamily: t.display,
          fontSize: 'clamp(52px, 22vw, 132px)',
          textTransform: t.caps ? 'uppercase' : 'none',
          color: t.ink,
          opacity: 0.13,
        }}
      >
        {wordmark}
      </p>

      <div
        className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-5 text-[11px]"
        style={{ borderColor: t.line, fontFamily: t.mono, opacity: 0.45 }}
      >
        {legal.map((l) => (
          <a key={l} href="#" className="min-h-[36px] leading-[36px] transition-opacity hover:opacity-100">
            {l}
          </a>
        ))}
      </div>
      {extra}
    </footer>
  )
}

/* ------------------------------------------------------------ small pieces */

/** Hover-reactive on a mouse, plain and instant on a finger. */
export function Magnetic({
  children,
  strength = 0.32,
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { strength?: number }) {
  const ref = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || isTouch() || prefersReducedMotion()) return
    const enter = () => gsap.to(el, { scale: 1.02, duration: 0.35, ease: 'power3.out' })
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      gsap.to(el, {
        x: (e.clientX - (r.left + r.width / 2)) * strength,
        y: (e.clientY - (r.top + r.height / 2)) * strength * 1.4,
        duration: 0.45,
        ease: 'power3.out',
      })
    }
    const leave = () =>
      gsap.to(el, { x: 0, y: 0, scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.5)' })
    el.addEventListener('pointerenter', enter)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointerenter', enter)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [strength])

  return (
    <button ref={ref} className={className} {...rest}>
      {children}
    </button>
  )
}

/** Label that rolls over on hover. Static and legible without one. */
export function Roll({ children, className }: { children: string; className?: string }) {
  return (
    <span className={`relative block overflow-hidden ${className ?? ''}`}>
      <span className="block transition-transform duration-[520ms] ease-[cubic-bezier(.2,.9,.2,1)] group-hover:-translate-y-full">
        {children}
      </span>
      <span
        aria-hidden
        className="absolute inset-0 block translate-y-full transition-transform duration-[520ms] ease-[cubic-bezier(.2,.9,.2,1)] group-hover:translate-y-0"
      >
        {children}
      </span>
    </span>
  )
}

/** Marquee whose speed and skew answer to scroll velocity. */
export function Marquee({
  items,
  t,
  speed = 42,
  reverse = false,
}: {
  items: string[]
  t: Theme
  speed?: number
  reverse?: boolean
}) {
  const track = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = track.current
    if (!el || prefersReducedMotion()) return
    let x = 0
    let raf = 0
    let last = performance.now()
    let vel = 0
    let lastY = window.scrollY
    const half = () => el.scrollWidth / 2

    const onScroll = () => {
      vel = window.scrollY - lastY
      lastY = window.scrollY
    }
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(50, now - last) / 1000
      last = now
      vel *= 0.9
      const dir = reverse ? -1 : 1
      x -= (speed * dir + vel * 5 * dir) * dt
      const w = half()
      if (w > 0) {
        if (x <= -w) x += w
        if (x >= 0) x -= w
      }
      el.style.transform = `translateX(${x}px) skewX(${Math.max(-6, Math.min(6, -vel * 0.12))}deg)`
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [speed, reverse])

  const row = [...items, ...items]
  return (
    <div
      className="relative overflow-hidden py-4"
      style={{ borderTop: `1px solid ${t.line}`, borderBottom: `1px solid ${t.line}` }}
    >
      <div ref={track} className="flex w-max gap-8 will-change-transform">
        {row.map((s, i) => (
          <span
            key={i}
            className="whitespace-nowrap text-[13px] uppercase tracking-[0.2em]"
            style={{ fontFamily: t.mono, opacity: i % 2 ? 0.4 : 0.8 }}
          >
            {s}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Native disclosure, so it works with no JS and reads to a screen reader. */
export function Faq({ t, items, title }: { t: Theme; items: [string, string][]; title: string }) {
  return (
    <section className="relative z-40 px-5 py-14" style={{ background: t.bg, color: t.ink }}>
      <h2 className="text-[10px] uppercase tracking-[0.26em]" style={{ fontFamily: t.mono, opacity: 0.45 }}>
        {title}
      </h2>
      <div className="mt-5" style={{ borderTop: `1px solid ${t.line}` }}>
        {items.map(([q, a]) => (
          <details key={q} className="group" style={{ borderBottom: `1px solid ${t.line}` }}>
            <summary className="flex min-h-[62px] cursor-pointer list-none items-center gap-4 py-4 text-[16px] leading-[1.35] [&::-webkit-details-marker]:hidden">
              <span className="flex-1">{q}</span>
              <span
                aria-hidden
                className="grid h-7 w-7 shrink-0 place-items-center transition-transform duration-300 group-open:rotate-45"
                style={{ border: `1px solid ${t.line}` }}
              >
                <svg viewBox="0 0 14 14" className="h-3 w-3" stroke="currentColor" strokeWidth="1.4">
                  <path d="M7 1v12M1 7h12" />
                </svg>
              </span>
            </summary>
            <p className="max-w-[42ch] pb-5 text-[15px] leading-[1.65]" style={{ opacity: 0.7 }}>
              {a}
            </p>
          </details>
        ))}
      </div>
    </section>
  )
}

/** Social proof without stock faces: initials, a score, and the actual words. */
export function Reviews({
  t,
  title,
  score,
  count,
  items,
}: {
  t: Theme
  title: string
  score: string
  count: string
  items: { who: string; where: string; body: string; stars: number }[]
}) {
  return (
    <section className="relative z-40 px-5 py-14" style={{ background: t.bg, color: t.ink }}>
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-[10px] uppercase tracking-[0.26em]" style={{ fontFamily: t.mono, opacity: 0.45 }}>
          {title}
        </h2>
        <p className="text-[11px]" style={{ fontFamily: t.mono, opacity: 0.55 }}>
          {score} / 5 — {count}
        </p>
      </div>

      <ul
        className="no-bar -mx-5 mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5"
        style={{ scrollbarWidth: 'none' }}
      >
        {items.map((r) => (
          <li
            key={r.who}
            className="w-[78vw] max-w-[320px] shrink-0 snap-start p-5"
            style={{ border: `1px solid ${t.line}`, background: t.panel }}
          >
            <div className="flex items-center gap-2" aria-label={`${r.stars} out of 5`}>
              {Array.from({ length: 5 }, (_, i) => (
                <span
                  key={i}
                  aria-hidden
                  className="block h-[3px] w-5"
                  style={{ background: i < r.stars ? t.accent : t.line }}
                />
              ))}
            </div>
            <p className="mt-4 text-[15px] leading-[1.55]">{r.body}</p>
            <p className="mt-4 text-[11px] uppercase tracking-[0.16em]" style={{ fontFamily: t.mono, opacity: 0.5 }}>
              {r.who} — {r.where}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Big numbers with a unit and a caption. */
export function Stats({
  t,
  items,
  title,
}: {
  t: Theme
  items: [string, string, string][]
  title?: string
}) {
  return (
    <section className="relative z-40 px-5 py-12" style={{ background: t.bg, color: t.ink }}>
      {title && (
        <h2
          className="mb-6 text-[10px] uppercase tracking-[0.26em]"
          style={{ fontFamily: t.mono, opacity: 0.45 }}
        >
          {title}
        </h2>
      )}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-8">
        {items.map(([v, u, k]) => (
          <div key={k} style={{ borderTop: `1px solid ${t.line}`, paddingTop: 14 }}>
            <dt
              className="leading-[0.95] tracking-[-0.03em]"
              style={{ fontFamily: t.display, fontSize: 'clamp(34px, 11vw, 54px)' }}
            >
              {v}
              <span className="text-[0.42em]" style={{ opacity: 0.55 }}>
                {' '}
                {u}
              </span>
            </dt>
            <dd className="mt-2 text-[12px] leading-[1.45]" style={{ opacity: 0.6 }}>
              {k}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Desktop-only pointer ring. It never carries information a finger cannot get. */
export function Cursor({ t }: { t: Theme }) {
  const dot = useRef<HTMLDivElement>(null)
  const [label, setLabel] = useState('')

  useEffect(() => {
    const el = dot.current
    if (!el || isTouch() || prefersReducedMotion()) return
    let x = innerWidth / 2
    let y = innerHeight / 2
    let tx = x
    let ty = y
    let raf = 0
    const move = (e: PointerEvent) => {
      tx = e.clientX
      ty = e.clientY
      const hit = (e.target as HTMLElement)?.closest?.('[data-cursor]') as HTMLElement | null
      setLabel(hit?.dataset.cursor ?? '')
      const interactive = (e.target as HTMLElement)?.closest?.('a,button,summary,input')
      el.style.setProperty('--s', hit ? '2.6' : interactive ? '1.7' : '1')
    }
    const tick = () => {
      raf = requestAnimationFrame(tick)
      x += (tx - x) * 0.18
      y += (ty - y) * 0.18
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(var(--s, 1))`
    }
    window.addEventListener('pointermove', move)
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
    }
  }, [])

  if (typeof window !== 'undefined' && isTouch()) return null

  return (
    <div
      ref={dot}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[90] hidden h-8 w-8 place-items-center rounded-full transition-[background] duration-200 md:grid"
      style={{
        border: `1px solid ${t.accent}`,
        background: label ? t.accent : 'transparent',
        mixBlendMode: 'difference',
      }}
    >
      <span
        className="text-[7px] uppercase tracking-[0.1em]"
        style={{ fontFamily: t.mono, color: t.accentInk, opacity: label ? 1 : 0 }}
      >
        {label}
      </span>
    </div>
  )
}
