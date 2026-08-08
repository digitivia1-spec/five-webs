import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../lib/device'
import type { Theme } from './theme'

const base = () => import.meta.env.BASE_URL

/**
 * Is this image actually present?
 *
 * Every photographic slot on the site is optional. If the file is there the
 * page uses it, if it is not the page falls back to what it drew itself, and
 * the layout is identical either way. That is what lets photography be dropped
 * in later without a single code change.
 */
export function usePhoto(path: string) {
  const [ok, setOk] = useState<boolean | null>(null)
  useEffect(() => {
    let alive = true
    const img = new Image()
    img.onload = () => alive && setOk(true)
    img.onerror = () => alive && setOk(false)
    img.src = base() + path
    return () => {
      alive = false
    }
  }, [path])
  return ok
}

export type Credit = { file: string; photographer: string; url: string; source: string }

/** Credits are read from the file the fetcher writes, so they can never drift
 *  out of step with the images actually on the page. */
export function useCredits() {
  const [c, setC] = useState<Credit[]>([])
  useEffect(() => {
    let alive = true
    fetch(base() + 'credits.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((j) => alive && setC(Array.isArray(j) ? j : []))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  return c
}

/**
 * A photograph placed rather than pasted.
 *
 * A stock frame dropped straight onto a designed page sits on top of it: its
 * own white balance, its own contrast, a hard rectangle. So every image gets
 * the page's grade pushed through it, the page's grain over it, and a parallax
 * offset so it sits in the scroll rather than on the glass. Same treatment
 * everywhere, which is what makes five different photographs read as one site.
 */
export function Photo({
  src,
  alt,
  t,
  ratio = '4 / 3',
  grade = 0.22,
  parallax = 40,
  className = '',
}: {
  src: string
  alt: string
  t: Theme
  ratio?: string
  grade?: number
  parallax?: number
  className?: string
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const img = useRef<HTMLImageElement>(null)
  const reduced = prefersReducedMotion()

  useEffect(() => {
    const el = wrap.current
    const pic = img.current
    if (!el || !pic || reduced || parallax === 0) return
    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const r = el.getBoundingClientRect()
      if (r.bottom < -200 || r.top > innerHeight + 200) return
      // -1 above the fold, +1 below it
      const p = (r.top + r.height / 2 - innerHeight / 2) / (innerHeight / 2 + r.height / 2)
      pic.style.transform = `translate3d(0, ${p * parallax}px, 0) scale(1.14)`
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [reduced, parallax])

  return (
    <div
      ref={wrap}
      className={`relative overflow-hidden ${className}`}
      style={{ aspectRatio: ratio, background: t.panel }}
    >
      <img
        ref={img}
        src={base() + src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover will-change-transform"
        style={{ filter: 'saturate(0.86) contrast(1.06)', transform: 'scale(1.14)' }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: t.accent, mixBlendMode: 'overlay', opacity: grade }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: t.bg, mixBlendMode: 'multiply', opacity: grade * 0.7 }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  )
}

/** A full-bleed section that only exists when its photograph does. */
export function PhotoBand({
  src,
  alt,
  t,
  kicker,
  title,
  body,
}: {
  src: string
  alt: string
  t: Theme
  kicker: string
  title: string
  body: string
}) {
  const ok = usePhoto(src)
  if (!ok) return null
  return (
    <section className="relative z-40 py-14" style={{ background: t.bg, color: t.ink }}>
      <div className="px-5">
        <h2
          className="text-[10px] uppercase tracking-[0.26em]"
          style={{ fontFamily: t.mono, opacity: 0.45 }}
        >
          {kicker}
        </h2>
      </div>
      <Photo src={src} alt={alt} t={t} ratio="4 / 5" className="mt-5" />
      <div className="px-5">
        <p
          className="mt-6 text-[11vw] leading-[0.98] tracking-[-0.03em] sm:text-[46px]"
          style={{ fontFamily: t.display, textTransform: t.caps ? 'uppercase' : 'none' }}
        >
          {title}
        </p>
        <p className="mt-4 max-w-[34ch] text-[15px] leading-[1.6]" style={{ opacity: 0.7 }}>
          {body}
        </p>
      </div>
    </section>
  )
}

/** Photographer credits, rendered only for images that are actually present. */
export function PhotoCredits({ t, prefix }: { t: Theme; prefix: string }) {
  const credits = useCredits().filter((c) => c.file.startsWith(prefix))
  if (!credits.length) return null
  return (
    <p
      className="mt-6 text-[10px] leading-[1.7]"
      style={{ fontFamily: t.mono, opacity: 0.38 }}
    >
      Photography:{' '}
      {credits.map((c, i) => (
        <span key={c.file}>
          {i > 0 && ' · '}
          <a href={c.url} className="underline underline-offset-2" target="_blank" rel="noreferrer">
            {c.photographer}
          </a>
        </span>
      ))}{' '}
      — {credits[0].source}
    </p>
  )
}
