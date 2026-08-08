import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Massing from './Massing'
import { FLOORS } from './plans'
import { useSmoothScroll, useScrollTriggerCleanup } from '../../lib/smooth'
import { canRender3D, dprCap, perfTier, prefersReducedMotion } from '../../lib/device'
import { Cursor, Faq, Footer, Header, Marquee, Reviews, Stats } from '../../ui/Chrome'
import { PhotoBand, PhotoCredits } from '../../ui/Photo'
import type { Theme } from '../../ui/theme'

gsap.registerPlugin(ScrollTrigger)

const PAPER = '#f2f1ed'
const INK = '#0c0c0c'
const STONE = '#b0a392'

const T: Theme = {
  bg: PAPER,
  panel: '#e9e8e3',
  ink: INK,
  dim: 'rgba(12,12,12,0.66)',
  line: 'rgba(12,12,12,0.16)',
  accent: INK,
  accentInk: PAPER,
  display: "'Space Grotesk', sans-serif",
  body: "'Archivo', sans-serif",
  mono: "'JetBrains Mono', monospace",
  caps: true,
}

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
              camera={{ fov: 30, position: [4.4, 0.95, 9.2], near: 0.05, far: 90 }}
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
            'linear-gradient(0deg,#f2f1ed 0%,rgba(242,241,237,0.93) 26%,rgba(242,241,237,0.62) 41%,rgba(242,241,237,0) 58%)',
        }}
      />

      <Cursor t={T} />

      <Header
        t={T}
        ease="plumb"
        brand={
          <span
            className="text-[13px] font-bold uppercase tracking-[0.3em]"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Section
          </span>
        }
        nav={[
          { label: 'Residences', href: '#', meta: '29' },
          { label: 'Availability', href: '#', meta: '12 left' },
          { label: 'The plan', href: '#' },
          { label: 'Neighbourhood', href: '#' },
          { label: 'The team', href: '#' },
          { label: 'Enquire', href: '#' },
        ]}
        right={
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.22em] opacity-45 sm:inline">
            Nine plates
          </span>
        }
      />

      <div className="relative z-30">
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
            Nine storeys on Rue Mercière. Scroll and it comes apart into the nine
            drawings it was, then puts itself back.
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
        <div className="relative z-40" style={{ background: PAPER }}>
          <Marquee
            t={T}
            items={[
              'Twelve residences left',
              'Completion Q3 next year',
              'Viewings Thursday and Saturday',
              'Flat slab, 240 mm',
              'Lime render, anodised frames',
            ]}
          />
        </div>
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

        <PhotoBand
          src="estate/facade.jpg"
          alt="The completed facade"
          t={T}
          kicker="Built"
          title="Lime render, anodised frames"
          body="The envelope is two materials and one detail, repeated nine times. It was chosen because it can be repaired by anyone with a trowel in thirty years."
        />

        <Availability />

        <Stats
          t={T}
          title="The building in numbers"
          items={[
            ['29', 'homes', 'Twenty nine apartments across seven typical plates and one crown.'],
            ['3.15', 'm', 'Floor to floor. High enough that the light reaches the back wall.'],
            ['240', 'mm', 'Flat slab. No downstands, so no ceiling you have to design around.'],
            ['12', 'left', 'As of this morning. The rail on the right shows which plates.'],
          ]}
        />

        <Reviews
          t={T}
          title="From the first residents"
          score="4.7"
          count="19 handovers"
          items={[
            { who: 'Perrin', where: 'Level 03', stars: 5, body: 'The ceiling is flat. I did not know that was a feature until I lived under a downstand for nine years.' },
            { who: 'Achterberg', where: 'Level 06', stars: 5, body: 'They gave me the drawings before I signed. Actual drawings, not a render of a sunset.' },
            { who: 'Sylla', where: 'Level 02', stars: 4, body: 'The balcony is deeper than the photos suggest. The lift was slow for the first month, then fixed.' },
            { who: 'Roth', where: 'Level 08', stars: 5, body: 'The setback terrace faces the parapet that drops away. Somebody thought about that.' },
          ]}
        />

        <Faq
          t={T}
          title="Before a viewing"
          items={[
            ['Can I see the drawings?', 'Yes, all of them, before you sign anything. Plans, sections, the window schedule and the render specification.'],
            ['Is the crown apartment sold?', 'Not yet. It is one apartment on level 08 with a terrace formed by the setback, and it is the only unit of its type.'],
            ['What is the service charge?', 'Estimated at 3.4 per square metre per month, reviewed annually with the accounts published to residents.'],
            ['Can I combine two apartments?', 'On a typical plate, yes, if you buy them before the party wall goes up. After that it is possible but expensive.'],
            ['Who is the architect?', 'A four person practice in the same city. They have built nine buildings and this is the tallest.'],
            ['When can I move in?', 'Q3 the year after next. We will not quote a month until the envelope is closed, because nobody honest can.'],
          ]}
        />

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

      <Footer
        t={T}
        wordmark="Section"
        blurb="Nine plates on Rue Mercière. One podium, seven typical, one crown. Sales office on the ground floor, open Thursday and Saturday."
        cols={[
          { title: 'Residences', items: ['Availability', 'Typical plate', 'Crown', 'Podium', 'Parking'] },
          { title: 'The building', items: ['Architecture', 'Materials', 'Sustainability', 'The team'] },
          { title: 'Practical', items: ['Service charge', 'Completion', 'Legal pack', 'Mortgage'] },
          { title: 'Visit', items: ['Book a viewing', 'Neighbourhood', 'Contact', 'Press'] },
        ]}
        socials={['Instagram', 'Email', 'Telephone', 'Sales office']}
        legal={['© 2026 Section', 'Fair housing notice', 'Standard operating procedures', 'Privacy', 'Terms']}
        newsletterLabel="We write when a plate is released, not otherwise"
        newsletterCta="Notify me"
        extra={<PhotoCredits t={T} prefix="estate/" />}
      />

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

/** The table an actual buyer opens first. */
function Availability() {
  const rows: [string, string, string, string, string][] = [
    ['08', 'Crown', '241 m²', '1 bed + terrace', 'On request'],
    ['07', 'Typical', '86 m²', '2 bed, north east', '€ 745,000'],
    ['06', 'Typical', '86 m²', '2 bed, north east', 'Reserved'],
    ['05', 'Typical', '62 m²', '1 bed, south west', '€ 528,000'],
    ['04', 'Typical', '86 m²', '2 bed, north east', '€ 712,000'],
    ['03', 'Typical', '62 m²', '1 bed, south west', 'Sold'],
    ['02', 'Typical', '104 m²', '3 bed, dual aspect', '€ 918,000'],
  ]
  return (
    <section className="relative z-40 px-5 py-14" style={{ background: PAPER, color: INK }}>
      <div className="flex items-end justify-between gap-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.26em] opacity-45">Availability</p>
        <p className="font-mono text-[11px] opacity-55">Updated this morning</p>
      </div>
      <h2
        className="mt-3 text-[12vw] font-bold uppercase leading-[0.9] tracking-[-0.04em] sm:text-[48px]"
        style={{ fontFamily: "'Space Grotesk', sans-serif" }}
      >
        What is left
      </h2>

      <ul className="mt-7 border-t" style={{ borderColor: T.line }}>
        {rows.map(([lvl, type, area, beds, price]) => {
          const gone = price === 'Sold' || price === 'Reserved'
          return (
            <li key={lvl} style={{ borderBottom: `1px solid ${T.line}` }}>
              <button
                type="button"
                disabled={gone}
                className="flex w-full items-center gap-3 py-4 text-start disabled:opacity-40"
                style={{ minHeight: 68 }}
              >
                <span className="w-7 font-mono text-[12px] tabular-nums opacity-50">{lvl}</span>
                <span className="flex-1">
                  <span className="block text-[15px]">{beds}</span>
                  <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-[0.16em] opacity-45">
                    {type} — {area}
                  </span>
                </span>
                <span
                  className="whitespace-nowrap font-mono text-[13px]"
                  style={{ color: gone ? undefined : STONE }}
                >
                  {price}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.18em] opacity-40">
        Prices exclude parking, which is €38,000 a space, twelve spaces.
      </p>
    </section>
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
