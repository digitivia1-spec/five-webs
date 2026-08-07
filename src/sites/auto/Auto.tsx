import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Wheel from './Wheel'
import { FINISHES } from './finishes'
import { useSmoothScroll, useScrollTriggerCleanup } from '../../lib/smooth'
import { canRender3D, dprCap, perfTier, prefersReducedMotion } from '../../lib/device'

gsap.registerPlugin(ScrollTrigger, SplitText)

const SHOP = '#121315'
const LIGHT = '#e7e9ec'

export default function Auto() {
  const deck = useMemo(() => ({ i: 1, t: 0 }), [])
  const progress = useMemo(() => ({ p: 0 }), [])
  const spin = useMemo(() => ({ angle: 0, vel: 0 }), [])
  const [i, setI] = useState(1)
  const [loop, setLoop] = useState<'always' | 'never'>('always')
  const reduced = prefersReducedMotion()
  const use3D = canRender3D() && perfTier() !== 'low'

  const root = useRef<HTMLDivElement>(null)
  const pad = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const [live, setLive] = useState(false)
  const configSection = useRef<HTMLElement>(null)

  useSmoothScroll()
  useScrollTriggerCleanup()

  useEffect(() => {
    const onVis = () => setLoop(document.hidden ? 'never' : 'always')
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  useEffect(() => {
    if (reduced) return
    const st = ScrollTrigger.create({
      trigger: root.current!,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        progress.p = self.progress
      },
    })
    return () => st.kill()
  }, [progress, reduced])

  // One horizontal drag does two things at once: it interpolates the paint and
  // it turns the wheel, so the surface you are judging is moving under the light
  // exactly while you change it.
  useEffect(() => {
    const node = pad.current
    const rail = strip.current
    if (!node || !rail) return
    let id: number | null = null
    let startX = 0
    let lastX = 0
    let lastT = 0
    let w = 390

    const paint = (frac: number) => {
      deck.t = frac
      rail.style.transform = `translateX(${-(deck.i + frac) * 100}%)`
    }
    const down = (e: PointerEvent) => {
      if (id !== null) return
      id = e.pointerId
      node.setPointerCapture(id)
      startX = lastX = e.clientX
      lastT = e.timeStamp
      w = node.clientWidth || 390
      gsap.killTweensOf(deck)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      const dx = e.clientX - lastX
      const dt = Math.max(8, e.timeStamp - lastT)
      lastX = e.clientX
      lastT = e.timeStamp
      spin.vel = -(dx / dt) * 5
      let frac = (startX - e.clientX) / (w * 0.62)
      if ((deck.i === 0 && frac < 0) || (deck.i === FINISHES.length - 1 && frac > 0)) frac *= 0.3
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
      const commit = Math.abs(deck.t) > 0.26
      const dir = deck.t > 0 ? 1 : -1
      const next = Math.max(0, Math.min(FINISHES.length - 1, deck.i + (commit ? dir : 0)))
      const o = { v: deck.t }
      gsap.to(o, {
        v: next === deck.i ? 0 : dir,
        duration: reduced ? 0 : 0.55,
        ease: 'torque',
        onUpdate: () => paint(o.v),
        onComplete: () => {
          deck.i = next
          deck.t = 0
          setI(next)
          paint(0)
        },
      })
      if (navigator.vibrate && commit) navigator.vibrate(9)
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
  }, [deck, reduced, spin])

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set('[data-fast]', { opacity: 1 })
      gsap.set('[data-hero-line]', { opacity: 1 })
      if (reduced) return
      const split = new SplitText('[data-hero-line]', { type: 'chars' })
      gsap.from(split.chars, {
        yPercent: 120,
        duration: 0.8,
        ease: 'torque',
        stagger: { each: 0.02 },
        delay: 0.1,
      })
      gsap.utils.toArray<HTMLElement>('[data-fast]').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 20,
          duration: 0.75,
          ease: 'torque',
          scrollTrigger: { trigger: el, start: 'top 88%' },
        })
      })
      ScrollTrigger.create({
        trigger: configSection.current!,
        start: 'top 45%',
        end: 'bottom 55%',
        onToggle: (self) => setLive(self.isActive),
      })
      return () => split.revert()
    }, root)
    return () => ctx.revert()
  }, [reduced])

  const f = FINISHES[i]

  return (
    <div
      ref={root}
      className="relative"
      style={{ background: SHOP, color: LIGHT, fontFamily: "'Archivo', system-ui, sans-serif" }}
    >
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(120% 70% at 50% 34%, #24272b 0%, #17191c 45%, #101113 100%)',
        }}
      />
      <div className="pointer-events-none fixed inset-0 z-0">
        {use3D ? (
          <Suspense fallback={<StillWheel accent={f.accent} />}>
            <Canvas
              frameloop={loop}
              dpr={dprCap()}
              gl={{ antialias: true, powerPreference: 'high-performance' }}
              camera={{ fov: 30, position: [0, 0.05, 5.1], near: 0.1, far: 40 }}
            >
              <Wheel deck={deck} progress={progress} spin={spin} />
            </Canvas>
          </Suspense>
        ) : (
          <StillWheel accent={f.accent} />
        )}
      </div>

      <div
        className="pointer-events-none fixed inset-0 z-[20]"
        style={{
          background:
            'linear-gradient(180deg, rgba(16,17,19,0.82) 0%, rgba(16,17,19,0) 20%, rgba(16,17,19,0) 40%, rgba(16,17,19,0.86) 100%)',
        }}
      />

      <div className="relative z-30">
        <header
          className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 pb-6 pt-[calc(0.9rem+var(--safe-t))]"
          style={{
            background: 'linear-gradient(180deg,#121315 0%,#121315 42%,rgba(18,19,21,0) 100%)',
            paddingInlineStart: 'calc(1.25rem + var(--safe-l))',
            paddingInlineEnd: 'calc(1.25rem + var(--safe-r))',
          }}
        >
          <Link
            to="/"
            className="-m-3 flex min-h-[44px] items-center p-3 text-[15px] font-black uppercase tracking-[0.24em]"
            style={{ fontFamily: "'Saira Condensed', sans-serif" }}
          >
            Torque
          </Link>
          <span
            className="font-mono text-[10px] uppercase tracking-[0.22em] transition-colors duration-300"
            style={{ color: f.accent }}
          >
            {f.code}
          </span>
        </header>

        <section className="relative flex min-h-[100dvh] flex-col justify-end px-5 pb-[calc(7rem+var(--safe-b))]">
          <p
            data-fast
            className="absolute inset-x-5 top-[calc(4rem+var(--safe-t))] font-mono text-[11px] uppercase tracking-[0.24em] text-white/50"
          >
            Forged monobloc — 20 inch — one part number
          </p>
          <h1
            className="uppercase leading-[0.78] tracking-[-0.02em]"
            style={{ fontFamily: "'Saira Condensed', sans-serif", fontWeight: 900 }}
          >
            {['One', 'wheel', 'five'].map((w) => (
              <span key={w} className="block overflow-hidden">
                <span data-hero-line className="block text-[24vw] opacity-0 sm:text-[112px]">
                  {w}
                </span>
              </span>
            ))}
            <span className="block overflow-hidden">
              <span
                data-hero-line
                className="block text-[24vw] opacity-0 transition-colors duration-500 sm:text-[112px]"
                style={{ color: f.accent }}
              >
                ways
              </span>
            </span>
          </h1>
          <p data-fast className="mt-5 max-w-[32ch] text-[15px] leading-[1.55] text-white/65">
            The casting never changes. Only what happens to it in the paint shop,
            and that is the part you have to see moving.
          </p>
        </section>

        <Panel
          k="THE CASTING"
          title="Forged, then cut"
          body="A 6061 billet squeezed at 8,000 tonnes, then machined for eleven minutes. Forging is why the spoke can be this thin at the hub."
        />

        {/* the configurator */}
        <section ref={configSection} className="relative min-h-[200dvh]">
          <div className="sticky top-0 flex h-[100dvh] flex-col justify-end overflow-hidden pb-[calc(7.5rem+var(--safe-b))]">
            <div className="px-5">
              <p
                className="font-mono text-[11px] uppercase tracking-[0.26em] transition-colors duration-300"
                style={{ color: f.accent }}
              >
                Finish {f.code} — {i + 1} of {FINISHES.length}
              </p>
            </div>
            <div className="mt-2 w-full overflow-hidden">
              <div ref={strip} className="flex w-full will-change-transform">
                {FINISHES.map((ff) => (
                  <div key={ff.code} className="w-full shrink-0 px-5">
                    <h2
                      className="uppercase leading-[0.84] tracking-[-0.02em]"
                      style={{
                        fontFamily: "'Saira Condensed', sans-serif",
                        fontWeight: 900,
                        fontSize: 'clamp(46px, 17vw, 96px)',
                      }}
                    >
                      {ff.name}
                    </h2>
                    <p className="mt-3 max-w-[34ch] text-[15px] leading-[1.55] text-white/65">
                      {ff.note}
                    </p>
                    <p className="mt-3 font-mono text-[12px] uppercase tracking-[0.18em] text-white/50">
                      {ff.price}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3 px-5">
              <div className="flex flex-1 gap-1.5">
                {FINISHES.map((ff, k) => (
                  <button
                    key={ff.code}
                    type="button"
                    aria-label={ff.name}
                    onClick={() => {
                      deck.i = k
                      deck.t = 0
                      setI(k)
                      spin.vel = (k - i) * 3
                      if (strip.current) strip.current.style.transform = `translateX(${-k * 100}%)`
                    }}
                    className="h-11 flex-1"
                  >
                    <span
                      className="block h-[3px] w-full transition-colors duration-300"
                      style={{ background: k === i ? ff.accent : 'rgba(231,233,236,0.2)' }}
                    />
                  </button>
                ))}
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
                Swipe
              </span>
            </div>
          </div>

          <div
            ref={pad}
            aria-hidden
            className="fixed inset-x-0 bottom-[calc(6rem+var(--safe-b))] z-40 h-[36dvh]"
            style={{ touchAction: 'pan-y', pointerEvents: live ? 'auto' : 'none' }}
          />
        </section>

        <section className="relative bg-[#121315] px-5 pb-[8dvh] pt-[12dvh]">
          <div
            className="pointer-events-none absolute inset-x-0 -top-[14dvh] h-[14dvh]"
            style={{ background: 'linear-gradient(180deg,rgba(18,19,21,0) 0%,#121315 100%)' }}
          />
          <p data-fast className="font-mono text-[11px] uppercase tracking-[0.26em] text-white/45">
            Numbers
          </p>
          <ul className="mt-5 border-t border-white/12 font-mono text-[12px]">
            {[
              ['Diameter', '20 in'],
              ['Width', '9.5 in'],
              ['Mass', '8.4 kg'],
              ['Offset', 'ET 35'],
              ['Load rating', '750 kg'],
              ['Process', 'Forged monobloc'],
              ['Tested', 'Cornering fatigue, 1.4 M cycles'],
            ].map(([k, v]) => (
              <li
                key={k}
                data-fast
                className="flex min-h-[52px] items-center justify-between gap-4 border-b border-white/12 py-3"
              >
                <span className="uppercase tracking-[0.18em] text-white/40">{k}</span>
                <span className="text-end">{v}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="relative flex min-h-[92dvh] flex-col justify-end px-5 pb-[calc(9.5rem+var(--safe-b))]">
          <div data-fast>
            <p
              className="font-mono text-[11px] uppercase tracking-[0.26em] transition-colors duration-300"
              style={{ color: f.accent }}
            >
              Built to order — nine weeks
            </p>
            <h2
              className="mt-3 uppercase leading-[0.8] tracking-[-0.02em]"
              style={{ fontFamily: "'Saira Condensed', sans-serif", fontWeight: 900, fontSize: 'clamp(52px, 21vw, 108px)' }}
            >
              Spec
              <br />
              yours
            </h2>
            <p className="mt-5 max-w-[32ch] text-[15px] leading-[1.55] text-white/65">
              Four wheels, one finish, one offset. We will not sell you a set that
              does not fit the car you told us about.
            </p>
          </div>
        </section>
      </div>

      <div
        className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(0.9rem+var(--safe-b))] pt-3"
        style={{
          background: 'linear-gradient(0deg,#121315 62%,rgba(18,19,21,0) 100%)',
          paddingInlineStart: 'calc(1rem + var(--safe-l))',
          paddingInlineEnd: 'calc(1rem + var(--safe-r))',
        }}
      >
        <button
          type="button"
          className="flex min-h-[54px] w-full items-center justify-between px-5 text-[15px] font-bold uppercase tracking-[0.06em] text-[#121315] transition-colors duration-500"
          style={{ background: f.accent, fontFamily: "'Saira Condensed', sans-serif" }}
        >
          <span>Configure a set</span>
          <span className="font-mono text-[11px] tracking-[0.16em] opacity-70">{f.name}</span>
        </button>
      </div>
    </div>
  )
}

function Panel({ k, title, body }: { k: string; title: string; body: string }) {
  return (
    <section className="relative flex min-h-[92dvh] flex-col justify-end px-5 pb-[16dvh]">
      <div data-fast className="max-w-[30ch]">
        <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-white/45">{k}</p>
        <h2
          className="mt-3 uppercase leading-[0.86] tracking-[-0.02em]"
          style={{ fontFamily: "'Saira Condensed', sans-serif", fontWeight: 900, fontSize: 'clamp(44px, 15vw, 76px)' }}
        >
          {title}
        </h2>
        <p className="mt-4 text-[15px] leading-[1.55] text-white/65">{body}</p>
      </div>
    </section>
  )
}

function StillWheel({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 390 844" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="au-b" cx="50%" cy="34%" r="70%">
          <stop offset="0" stopColor="#24272b" />
          <stop offset="1" stopColor="#101113" />
        </radialGradient>
        <linearGradient id="au-p" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c9ced4" />
          <stop offset="0.5" stopColor="#7d8288" />
          <stop offset="1" stopColor="#4a4e53" />
        </linearGradient>
      </defs>
      <rect width="390" height="844" fill="url(#au-b)" />
      <circle cx="195" cy="330" r="168" fill="#0e0e0f" />
      <circle cx="195" cy="330" r="126" fill="none" stroke="url(#au-p)" strokeWidth="17" />
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2
        return (
          <line
            key={i}
            x1={195 + Math.cos(a) * 28}
            y1={330 + Math.sin(a) * 28}
            x2={195 + Math.cos(a) * 120}
            y2={330 + Math.sin(a) * 120}
            stroke="url(#au-p)"
            strokeWidth="26"
            strokeLinecap="round"
          />
        )
      })}
      <circle cx="195" cy="330" r="32" fill="#26282b" />
      <circle cx="195" cy="330" r="22" fill="none" stroke={accent} strokeWidth="4" />
    </svg>
  )
}
