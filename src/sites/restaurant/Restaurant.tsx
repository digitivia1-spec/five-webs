import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Material from './Material'
import { DISHES, RCOPY } from './dishes'
import { useSmoothScroll, useScrollTriggerCleanup } from '../../lib/smooth'
import { canRender3D, dprCap, perfTier, prefersReducedMotion } from '../../lib/device'

gsap.registerPlugin(ScrollTrigger)

type Lang = 'en' | 'ar'

export default function Restaurant() {
  const [lang, setLang] = useState<Lang>('en')
  const [i, setI] = useState(0)
  const [loop, setLoop] = useState<'always' | 'never'>('always')
  const deck = useMemo(() => ({ i: 0, t: 0 }), [])
  const reduced = prefersReducedMotion()
  const use3D = canRender3D() && perfTier() !== 'low'
  const t = RCOPY[lang]

  const [deckLive, setDeckLive] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const swipePad = useRef<HTMLDivElement>(null)
  const cards = useRef<HTMLDivElement>(null)
  const deckSection = useRef<HTMLElement>(null)

  useSmoothScroll()
  useScrollTriggerCleanup()

  useEffect(() => {
    const onVis = () => setLoop(document.hidden ? 'never' : 'always')
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  // The deck: one horizontal drag moves both the type and the wall behind it,
  // continuously. Release decides which dish the room settles on.
  useEffect(() => {
    const node = swipePad.current
    const track = cards.current
    if (!node || !track) return
    let id: number | null = null
    let startX = 0
    let w = node.clientWidth || 390
    const rtl = t.dir === 'rtl' ? -1 : 1

    const paint = (frac: number) => {
      deck.t = frac
      track.style.transform = `translateX(${-(deck.i + frac * rtl) * 100 * rtl}%)`
    }

    const down = (e: PointerEvent) => {
      if (id !== null) return
      id = e.pointerId
      node.setPointerCapture(id)
      startX = e.clientX
      w = node.clientWidth || 390
      gsap.killTweensOf(deck)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      let frac = ((startX - e.clientX) / (w * 0.72)) * rtl
      if ((deck.i === 0 && frac < 0) || (deck.i === DISHES.length - 1 && frac > 0)) frac *= 0.3
      paint(Math.max(-1, Math.min(1, frac)))
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      try {
        node.releasePointerCapture(id)
      } catch {
        /* gone */
      }
      id = null
      const commit = Math.abs(deck.t) > 0.28
      const dir = deck.t > 0 ? 1 : -1
      const next = Math.max(0, Math.min(DISHES.length - 1, deck.i + (commit ? dir : 0)))
      const o = { v: deck.t }
      gsap.to(o, {
        v: next === deck.i ? 0 : dir,
        duration: reduced ? 0 : 0.72,
        ease: 'simmer',
        onUpdate: () => paint(o.v),
        onComplete: () => {
          deck.i = next
          deck.t = 0
          setI(next)
          paint(0)
        },
      })
      if (navigator.vibrate && commit) navigator.vibrate(8)
    }

    node.addEventListener('pointerdown', down)
    node.addEventListener('pointermove', move)
    node.addEventListener('pointerup', up)
    node.addEventListener('pointercancel', up)
    paint(0)
    return () => {
      node.removeEventListener('pointerdown', down)
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerup', up)
      node.removeEventListener('pointercancel', up)
    }
  }, [deck, reduced, t.dir])

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set('[data-warm]', { opacity: 1 })
      if (reduced) return
      gsap.from('[data-hero-warm]', {
        opacity: 0,
        y: 30,
        duration: 1.3,
        ease: 'simmer',
        stagger: 0.12,
        delay: 0.2,
      })
      gsap.utils.toArray<HTMLElement>('[data-warm]').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 24,
          duration: 1.1,
          ease: 'simmer',
          scrollTrigger: { trigger: el, start: 'top 88%' },
        })
      })
      gsap.to('[data-hero-warm]', {
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: '[data-hero-sec]', start: 'top top', end: '65% top', scrub: true },
      })
      // the swipe surface only exists while the deck is on screen, otherwise it
      // would sit invisibly over the menu list and eat every tap
      ScrollTrigger.create({
        trigger: deckSection.current!,
        start: 'top 40%',
        end: 'bottom 60%',
        onToggle: (self) => setDeckLive(self.isActive),
      })
    }, root)
    return () => ctx.revert()
  }, [reduced])

  const d = DISHES[i]

  return (
    <div
      ref={root}
      dir={t.dir}
      lang={lang}
      className="relative text-[#f2e4ce]"
      style={{
        background: '#140b06',
        fontFamily:
          lang === 'ar'
            ? "'IBM Plex Sans Arabic', system-ui, sans-serif"
            : "'Archivo', system-ui, sans-serif",
      }}
    >
      <div className="pointer-events-none fixed inset-0 z-0">
        {use3D ? (
          <Suspense fallback={<StillWall />}>
            <Canvas frameloop={loop} dpr={dprCap()} gl={{ antialias: false }}>
              <Material deck={deck} />
            </Canvas>
          </Suspense>
        ) : (
          <StillWall />
        )}
      </div>

      <div
        className="pointer-events-none fixed inset-0 z-[15]"
        style={{
          background:
            'linear-gradient(180deg, rgba(12,7,4,0.72) 0%, rgba(12,7,4,0) 22%, rgba(12,7,4,0) 40%, rgba(12,7,4,0.78) 100%)',
        }}
      />

      <div className="relative z-30">
        <header
          className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 pb-6 pt-[calc(0.9rem+var(--safe-t))]"
          style={{
            background: 'linear-gradient(180deg,#120a05 0%,rgba(18,10,5,0.7) 50%,rgba(18,10,5,0) 100%)',
            paddingInlineStart: 'calc(1.25rem + var(--safe-l))',
            paddingInlineEnd: 'calc(1.25rem + var(--safe-r))',
          }}
        >
          <Link
            to="/"
            className="-m-3 flex min-h-[44px] items-center p-3 text-[19px]"
            style={{ fontFamily: lang === 'ar' ? "'Reem Kufi', sans-serif" : "'Bodoni Moda', serif" }}
          >
            {t.brand}
          </Link>
          <div className="flex items-center">
            {(['en', 'ar'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                aria-pressed={lang === l}
                className={`min-h-[44px] min-w-[44px] font-mono text-[11px] uppercase ${
                  lang === l ? 'text-[#f2e4ce]' : 'text-[#f2e4ce]/35'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </header>

        <section
          data-hero-sec
          className="relative flex min-h-[100dvh] flex-col justify-end px-5 pb-[calc(7rem+var(--safe-b))]"
        >
          <p
            data-hero-warm
            className="absolute inset-x-5 top-[calc(4rem+var(--safe-t))] font-mono text-[11px] uppercase tracking-[0.24em] text-[#f2e4ce]/60"
          >
            {t.kicker}
          </p>
          <h1
            data-hero-warm
            className="leading-[0.84] tracking-[-0.02em]"
            style={{
              fontFamily: lang === 'ar' ? "'Reem Kufi', sans-serif" : "'Bodoni Moda', serif",
              fontSize: 'clamp(56px, 22vw, 128px)',
              fontWeight: 400,
            }}
          >
            {t.h1a}
            <br />
            <em style={{ fontWeight: 900 }}>{t.h1b}</em>
          </h1>
          <p data-hero-warm className="mt-6 max-w-[32ch] text-[15px] leading-[1.6] text-[#f2e4ce]/75">
            {t.lede}
          </p>
        </section>

        {/* the menu: enormous type, swipe driven, wall follows */}
        <section ref={deckSection} className="relative min-h-[200dvh]">
          <div className="sticky top-0 flex h-[100dvh] flex-col justify-end overflow-hidden pb-[calc(7.5rem+var(--safe-b))]">
            <div className="px-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#f2e4ce]/55">
                {t.menu} — {d.n} {t.of} 06
              </p>
            </div>

            <div className="mt-3 w-full overflow-hidden">
              <div ref={cards} className="flex w-full will-change-transform">
                {DISHES.map((dd) => (
                  <div key={dd.n} className="w-full shrink-0 px-5">
                    <h2
                      className="leading-[0.86] tracking-[-0.025em]"
                      style={{
                        fontFamily:
                          lang === 'ar' ? "'Reem Kufi', sans-serif" : "'Bodoni Moda', serif",
                        fontSize: 'clamp(44px, 15.5vw, 92px)',
                        fontWeight: 500,
                      }}
                    >
                      {lang === 'ar' ? dd.ar : dd.en}
                    </h2>
                    <p className="mt-4 max-w-[34ch] text-[15px] leading-[1.6] text-[#f2e4ce]/75">
                      {lang === 'ar' ? dd.bodyAr : dd.bodyEn}
                    </p>
                    <p className="mt-4 font-mono text-[13px] tracking-[0.14em] text-[#f2e4ce]">
                      {lang === 'ar' ? dd.priceAr : dd.priceEn} {t.price}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-7 flex items-center gap-3 px-5">
              <div className="flex flex-1 gap-1.5">
                {DISHES.map((dd, k) => (
                  <span
                    key={dd.n}
                    className="h-[2px] flex-1 transition-colors duration-300"
                    style={{ background: k === i ? '#f2e4ce' : 'rgba(242,228,206,0.22)' }}
                  />
                ))}
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#f2e4ce]/55">
                {t.swipe}
              </span>
            </div>
          </div>

          {/* the swipe surface sits over the type band only, so vertical scroll
              stays with the page everywhere else */}
          <div
            ref={swipePad}
            aria-hidden
            className="fixed inset-x-0 bottom-[calc(6rem+var(--safe-b))] z-40 h-[34dvh]"
            style={{
              touchAction: 'pan-y',
              pointerEvents: deckLive ? 'auto' : 'none',
            }}
          />
        </section>

        <section className="relative px-5 pb-[6dvh] pt-[14dvh]">
          <p data-warm className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#f2e4ce]/55">
            {t.menu}
          </p>
          <ul className="mt-5 border-t border-[#f2e4ce]/15">
            {DISHES.map((dd, k) => (
              <li key={dd.n} data-warm className="border-b border-[#f2e4ce]/15">
                <button
                  type="button"
                  onClick={() => {
                    deck.i = k
                    deck.t = 0
                    setI(k)
                    if (cards.current) {
                      const rtl = t.dir === 'rtl' ? -1 : 1
                      cards.current.style.transform = `translateX(${-k * 100 * rtl}%)`
                    }
                  }}
                  className="flex min-h-[62px] w-full items-baseline gap-3 py-3 text-start active:opacity-70"
                >
                  <span className="font-mono text-[11px] text-[#f2e4ce]/45">{dd.n}</span>
                  <span className="text-[17px]">{lang === 'ar' ? dd.ar : dd.en}</span>
                  <span className="ms-auto font-mono text-[13px] text-[#f2e4ce]/70">
                    {lang === 'ar' ? dd.priceAr : dd.priceEn}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="relative flex min-h-[86dvh] flex-col justify-end px-5 pb-[calc(9rem+var(--safe-b))]">
          <div data-warm>
            <h2
              className="leading-[0.86] tracking-[-0.02em]"
              style={{
                fontFamily: lang === 'ar' ? "'Reem Kufi', sans-serif" : "'Bodoni Moda', serif",
                fontSize: 'clamp(48px, 18vw, 104px)',
                fontWeight: 900,
              }}
            >
              {t.book}
            </h2>
            <p className="mt-5 text-[15px] leading-[1.6] text-[#f2e4ce]/75">{t.hours}</p>
            <p className="mt-1 text-[15px] leading-[1.6] text-[#f2e4ce]/55">{t.addr}</p>
          </div>
        </section>
      </div>

      <div
        className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(0.9rem+var(--safe-b))] pt-3"
        style={{
          background: 'linear-gradient(0deg,#140b06 62%,rgba(20,11,6,0) 100%)',
          paddingInlineStart: 'calc(1rem + var(--safe-l))',
          paddingInlineEnd: 'calc(1rem + var(--safe-r))',
        }}
      >
        <button
          type="button"
          className="flex min-h-[54px] w-full items-center justify-between px-5 text-[15px] text-[#140b06]"
          style={{ background: '#f2e4ce' }}
        >
          <span>{t.book}</span>
          <span className="font-mono text-[11px] uppercase opacity-60">18:00 — 23:30</span>
        </button>
      </div>
    </div>
  )
}

function StillWall() {
  return (
    <svg viewBox="0 0 390 844" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="rs" cx="50%" cy="66%" r="70%">
          <stop offset="0" stopColor="#c65a3a" />
          <stop offset="0.45" stopColor="#5a2410" />
          <stop offset="1" stopColor="#140b06" />
        </radialGradient>
      </defs>
      <rect width="390" height="844" fill="url(#rs)" />
    </svg>
  )
}
