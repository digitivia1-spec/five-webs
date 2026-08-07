import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Massing from './Massing'
import { FLOORS } from './plans'
import { useSmoothScroll, useScrollTriggerCleanup } from '../../lib/smooth'
import { canRender3D, dprCap, perfTier, prefersReducedMotion } from '../../lib/device'

gsap.registerPlugin(ScrollTrigger)

const PAPER = '#f2f1ed'
const INK = '#0c0c0c'
const STONE = '#b0a392'

export default function Estate() {
  const progress = useMemo(() => ({ p: 0 }), [])
  const focus = useMemo(() => ({ floor: 4, smooth: 4 }), [])
  const [floor, setFloor] = useState(4)
  const [loop, setLoop] = useState<'always' | 'never'>('always')
  const reduced = prefersReducedMotion()
  const use3D = canRender3D() && perfTier() !== 'low'

  const root = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  const planPath = useRef<SVGPathElement>(null)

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

  // The rail is the whole interaction: drag it and the camera rides to that
  // plate while the plan under your thumb redraws itself.
  useEffect(() => {
    const node = rail.current
    if (!node) return
    let id: number | null = null
    let startY = 0
    let startFloor = 4

    const pick = (y: number) => {
      const r = node.getBoundingClientRect()
      const f = Math.round(((r.bottom - y) / r.height) * (FLOORS.length - 1))
      return Math.max(0, Math.min(FLOORS.length - 1, f))
    }
    const set = (f: number) => {
      if (f === focus.floor) return
      focus.floor = f
      setFloor(f)
      if (navigator.vibrate) navigator.vibrate(6)
    }
    const down = (e: PointerEvent) => {
      if (id !== null) return
      id = e.pointerId
      node.setPointerCapture(id)
      startY = e.clientY
      startFloor = focus.floor
      set(pick(e.clientY))
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      const r = node.getBoundingClientRect()
      const step = r.height / (FLOORS.length - 1)
      set(
        Math.max(
          0,
          Math.min(FLOORS.length - 1, startFloor + Math.round((startY - e.clientY) / step)),
        ),
      )
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      try {
        node.releasePointerCapture(id)
      } catch {
        /* gone */
      }
      id = null
    }
    node.addEventListener('pointerdown', down)
    node.addEventListener('pointermove', move)
    node.addEventListener('pointerup', up)
    node.addEventListener('pointercancel', up)
    return () => {
      node.removeEventListener('pointerdown', down)
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerup', up)
      node.removeEventListener('pointercancel', up)
    }
  }, [focus])

  // redraw the plan whenever the floor changes
  useEffect(() => {
    const el = planPath.current
    if (!el) return
    const len = el.getTotalLength()
    el.style.strokeDasharray = String(len)
    if (reduced) {
      el.style.strokeDashoffset = '0'
      return
    }
    gsap.fromTo(
      el,
      { strokeDashoffset: len },
      { strokeDashoffset: 0, duration: 0.85, ease: 'plumb' },
    )
  }, [floor, reduced])

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set('[data-up]', { opacity: 1 })
      if (reduced) return
      gsap.set('[data-rail]', { autoAlpha: 0, x: 40 })
      gsap.from('[data-hero-up]', {
        opacity: 0,
        y: 26,
        duration: 1,
        ease: 'plumb',
        stagger: 0.1,
        delay: 0.2,
      })
      gsap.utils.toArray<HTMLElement>('[data-up]').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 24,
          duration: 0.95,
          ease: 'plumb',
          scrollTrigger: { trigger: el, start: 'top 88%' },
        })
      })
      ScrollTrigger.create({
        trigger: '[data-after-hero]',
        start: 'top 70%',
        onEnter: () => gsap.to('[data-rail]', { autoAlpha: 1, x: 0, duration: 0.8, ease: 'plumb' }),
        onLeaveBack: () => gsap.to('[data-rail]', { autoAlpha: 0, x: 40, duration: 0.5, ease: 'plumb' }),
      })
    }, root)
    return () => ctx.revert()
  }, [reduced])

  const f = FLOORS[floor]

  return (
    <div
      ref={root}
      className="relative"
      style={{ background: PAPER, color: INK, fontFamily: "'Archivo', system-ui, sans-serif" }}
    >
      <div className="pointer-events-none fixed inset-0 z-0" style={{ background: PAPER }} />
      <div className="pointer-events-none fixed inset-0 z-0">
        {use3D ? (
          <Suspense fallback={null}>
            <Canvas
              frameloop={loop}
              dpr={dprCap()}
              gl={{ antialias: true }}
              camera={{ fov: 30, position: [0, 9.4, 0.02], near: 0.05, far: 60 }}
            >
              <Massing progress={progress} focus={focus} />
            </Canvas>
          </Suspense>
        ) : (
          <StillMassing />
        )}
      </div>

      {/* reading floor: the massing is black glazing on white slabs, so the copy
          keeps its own paper under it rather than hoping for a light band */}
      <div
        className="pointer-events-none fixed inset-0 z-[25]"
        style={{
          background:
            'linear-gradient(0deg,#f2f1ed 0%,rgba(242,241,237,0.94) 30%,rgba(242,241,237,0.55) 48%,rgba(242,241,237,0) 66%)',
        }}
      />

      <div className="relative z-30">
        <header
          className="fixed inset-x-0 top-0 z-40 flex items-start justify-between px-5 pb-16 pt-[calc(0.9rem+var(--safe-t))]"
          style={{
            background:
              'linear-gradient(180deg,#f2f1ed 0%,#f2f1ed 52%,rgba(242,241,237,0.72) 76%,rgba(242,241,237,0) 100%)',
            paddingInlineStart: 'calc(1.25rem + var(--safe-l))',
            paddingInlineEnd: 'calc(1.25rem + var(--safe-r))',
          }}
        >
          <Link
            to="/"
            className="-m-3 flex min-h-[44px] items-center p-3 text-[13px] font-bold uppercase tracking-[0.3em]"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Section
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] opacity-45">
            Nine plates
          </span>
        </header>

        <section className="relative flex min-h-[100dvh] flex-col justify-end px-5 pb-[calc(7rem+var(--safe-b))]">
          <p
            data-hero-up
            className="absolute inset-x-5 top-[calc(4rem+var(--safe-t))] font-mono text-[11px] uppercase tracking-[0.24em] opacity-50"
          >
            14 Rue Mercière — a nine storey building
          </p>
          <h1
            data-hero-up
            className="text-[21vw] font-bold uppercase leading-[0.82] tracking-[-0.05em] sm:text-[96px]"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            The
            <br />
            plan
            <br />
            <span style={{ color: STONE }}>rises</span>
          </h1>
          <p data-hero-up className="mt-6 max-w-[32ch] text-[15px] leading-[1.6] opacity-70">
            Every plate starts flat on the ground, the way it is drawn. Scroll and
            the drawing stands up.
          </p>
        </section>

        <span data-after-hero />

        <Panel
          k="THE RULE"
          title={
            <>
              Nine plates,
              <br />
              three plans
            </>
          }
          body="A podium that takes the street, seven identical residential plates, and a crown that steps back. There is no fourth idea in this building."
        />
        <Panel
          k="INSIDE"
          align="end"
          title={
            <>
              You pass
              <br />
              through it
            </>
          }
          body="The camera does not orbit a model. It descends the same way you would, between the slab above and the slab below, at the height of a person."
        />

        <section className="relative min-h-[150dvh] px-5">
          <div className="sticky top-0 flex h-[100dvh] flex-col justify-end pb-[calc(6.5rem+var(--safe-b))]">
            <div style={{ maxWidth: 'calc(100% - 5rem)' }}>
              <p className="font-mono text-[11px] uppercase tracking-[0.26em]" style={{ color: STONE }}>
                Level {f.label} — {f.plan.name}
              </p>
              <h2
                className="mt-2 text-[13vw] font-bold uppercase leading-[0.88] tracking-[-0.04em] sm:text-[54px]"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                {f.plan.area}
              </h2>
              <p className="mt-3 max-w-[26ch] text-[15px] leading-[1.55] opacity-70">{f.note}</p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] opacity-45">
                {f.plan.units}
              </p>

              <svg viewBox="0 0 200 200" className="mt-5 h-[124px] w-[124px]">
                <rect x="0.5" y="0.5" width="199" height="199" fill="none" stroke="rgba(12,12,12,0.1)" />
                <path
                  ref={planPath}
                  d={f.plan.svg}
                  fill="none"
                  stroke={INK}
                  strokeWidth="3"
                  strokeLinejoin="miter"
                />
              </svg>
            </div>
          </div>
        </section>

        <section className="relative px-5 pb-[8dvh] pt-[10dvh]" style={{ background: PAPER }}>
          <p data-up className="font-mono text-[11px] uppercase tracking-[0.26em] opacity-45">
            The sheet
          </p>
          <ul className="mt-5 border-t border-black/12 font-mono text-[12px]">
            {[
              ['Storeys', 'Nine, plus plant'],
              ['Structure', 'Flat slab, 240 mm'],
              ['Floor to floor', '3.15 m'],
              ['Envelope', 'Lime render, anodised frames'],
              ['Apartments', 'Twenty nine'],
              ['Aspect', 'North east, south west'],
              ['Completion', 'Q3, the year after next'],
            ].map(([k, v]) => (
              <li
                key={k}
                data-up
                className="flex min-h-[52px] items-center justify-between gap-4 border-b border-black/12 py-3"
              >
                <span className="uppercase tracking-[0.18em] opacity-45">{k}</span>
                <span className="text-end">{v}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="relative flex min-h-[92dvh] flex-col justify-end px-5 pb-[calc(9rem+var(--safe-b))]">
          <div data-up>
            <p className="font-mono text-[11px] uppercase tracking-[0.26em]" style={{ color: STONE }}>
              Twelve left
            </p>
            <h2
              className="mt-3 text-[19vw] font-bold uppercase leading-[0.82] tracking-[-0.05em] sm:text-[84px]"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Come
              <br />
              and see
            </h2>
            <p className="mt-5 max-w-[32ch] text-[15px] leading-[1.6] opacity-70">
              Viewings on site, Thursdays and Saturdays. Bring a tape measure, we
              will not mind.
            </p>
          </div>
        </section>
      </div>

      {/* floor rail: trailing edge, lower half, one thumb */}
      <div
        data-rail
        ref={rail}
        className="fixed bottom-[calc(6.5rem+var(--safe-b))] z-40 flex w-[56px] flex-col-reverse justify-between"
        style={{
          insetInlineEnd: 'calc(0.35rem + var(--safe-r))',
          height: 'min(40dvh, 300px)',
          touchAction: 'none',
        }}
      >
        {FLOORS.map((fl, i) => (
          <div key={i} className="flex flex-1 items-center justify-end gap-2 pe-2">
            <span
              className="font-mono text-[10px] tabular-nums transition-opacity duration-200"
              style={{ opacity: i === floor ? 1 : 0.3 }}
            >
              {fl.label}
            </span>
            <span
              className="block transition-all duration-200"
              style={{
                width: i === floor ? 26 : 12,
                height: 2,
                background: i === floor ? INK : 'rgba(12,12,12,0.35)',
              }}
            />
          </div>
        ))}
      </div>

      <div
        className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(0.9rem+var(--safe-b))] pt-3"
        style={{
          background: 'linear-gradient(0deg,#f2f1ed 60%,rgba(242,241,237,0) 100%)',
          paddingInlineStart: 'calc(1rem + var(--safe-l))',
          paddingInlineEnd: 'calc(1rem + var(--safe-r))',
        }}
      >
        <button
          type="button"
          className="flex min-h-[54px] w-full items-center justify-between px-5 text-[15px]"
          style={{ background: INK, color: PAPER }}
        >
          <span>Book a viewing</span>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
            Level {f.label}
          </span>
        </button>
      </div>
    </div>
  )
}

function Panel({
  k,
  title,
  body,
  align = 'start',
}: {
  k: string
  title: React.ReactNode
  body: string
  align?: 'start' | 'end'
}) {
  return (
    <section className="relative flex min-h-[92dvh] flex-col justify-end px-5 pb-[16dvh]">
      <div data-up className={align === 'end' ? 'ms-auto max-w-[28ch] text-end' : 'max-w-[28ch]'}>
        <p className="font-mono text-[11px] uppercase tracking-[0.26em] opacity-45">{k}</p>
        <h2
          className="mt-3 text-[13vw] font-bold uppercase leading-[0.88] tracking-[-0.04em] sm:text-[52px]"
          style={{ fontFamily: "'Space Grotesk', sans-serif" }}
        >
          {title}
        </h2>
        <p className="mt-4 text-[15px] leading-[1.6] opacity-70">{body}</p>
      </div>
    </section>
  )
}

function StillMassing() {
  return (
    <svg viewBox="0 0 390 700" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <rect width="390" height="700" fill="#f2f1ed" />
      {Array.from({ length: 9 }, (_, i) => {
        const y = 470 - i * 40
        const w = i < 2 ? 210 : i < 8 ? 180 : 140
        return (
          <g key={i}>
            <polygon
              points={`${195 - w / 2},${y} ${195 + w / 2},${y - 22} ${195 + w / 2},${y + 10} ${195 - w / 2},${y + 32}`}
              fill={i === 4 ? '#b0a392' : '#0c0c0c'}
            />
            <polygon
              points={`${195 - w / 2},${y - 6} ${195 + w / 2},${y - 28} ${195 + w / 2},${y - 22} ${195 - w / 2},${y}`}
              fill="#e9e7e1"
            />
          </g>
        )
      })}
    </svg>
  )
}
