import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Canvas } from '@react-three/fiber'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Headphones from './Headphones'
import Poster from './Poster'
import SlideToAdd from './SlideToAdd'
import { createSpin, useSpinDrag, nudge, type Spin } from './spin'
import { useSmoothScroll, useScrollTriggerCleanup } from '../../lib/smooth'
import { canRender3D, dprCap, perfTier, prefersReducedMotion } from '../../lib/device'

gsap.registerPlugin(ScrollTrigger, SplitText)

const PRICE = '£349'

const FACES = [
  {
    tag: 'FACE 01 / CUP',
    title: 'The cup',
    body: 'One turned aluminium disc, one moulded shell. No screws on the outside, because a screw on the outside is a decision someone gave up on.',
    stats: [
      ['40 mm', 'driver'],
      ['284 g', 'pair'],
    ],
  },
  {
    tag: 'FACE 02 / BAND',
    title: 'The band',
    body: 'Sprung steel under a leather crown. It holds 3.1 newtons at your head, measured, not guessed, and it holds it after a thousand flexes.',
    stats: [
      ['3.1 N', 'clamp'],
      ['1,000', 'flex cycles'],
    ],
  },
  {
    tag: 'FACE 03 / SCALE',
    title: 'The scale',
    body: 'Eleven detents a side, laser-etched into the yoke. You find your number once and you never hunt for it again in the dark.',
    stats: [
      ['11', 'detents'],
      ['22 mm', 'travel'],
    ],
  },
  {
    tag: 'FACE 04 / CABLE',
    title: 'The cable',
    body: 'It comes out of one cup and it comes out of your hand. When it frays in year six you buy a cable, not a pair of headphones.',
    stats: [
      ['1.4 m', 'length'],
      ['3.5 mm', 'both ends'],
    ],
  },
]

export default function Commerce() {
  const spin = useMemo(() => createSpin(), [])
  const progress = useMemo(() => ({ p: 0 }), [])
  const [face, setFace] = useState(0)
  const [hinted, setHinted] = useState(false)
  const [bag, setBag] = useState(0)
  const [loop, setLoop] = useState<'always' | 'never'>('always')
  const reduced = prefersReducedMotion()
  const use3D = canRender3D() && perfTier() !== 'low'

  const root = useRef<HTMLDivElement>(null)
  const readout = useRef<HTMLSpanElement>(null)
  const dial = useRef<SVGCircleElement>(null)
  const bagChip = useRef<HTMLSpanElement>(null)

  useSmoothScroll()
  useScrollTriggerCleanup()

  const onFirstDrag = useCallback(() => setHinted(true), [])
  const pad = useSpinDrag(spin, onFirstDrag)

  const onAdd = useCallback(
    (n: number) => {
      setBag((b) => Math.max(0, b + n))
      if (!prefersReducedMotion() && bagChip.current) {
        gsap.fromTo(
          bagChip.current,
          { scale: 0.4, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.5, ease: 'mass' },
        )
      }
    },
    [],
  )

  useEffect(() => {
    let raf = 0
    let last = -1
    const loopFn = () => {
      raf = requestAnimationFrame(loopFn)
      const deg = ((((spin.angle * 180) / Math.PI) % 360) + 360) % 360
      if (readout.current) readout.current.textContent = deg.toFixed(0).padStart(3, '0')
      if (dial.current) dial.current.style.transform = `rotate(${deg}deg)`
      if (spin.face !== last) {
        last = spin.face
        setFace(spin.face)
      }
    }
    raf = requestAnimationFrame(loopFn)
    return () => cancelAnimationFrame(raf)
  }, [spin])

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

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set('[data-hero-line]', { opacity: 1 })
      if (reduced) return
      gsap.set('[data-buybar]', { yPercent: 100 })
      const split = new SplitText('[data-hero-line]', { type: 'chars' })
      gsap.from(split.chars, {
        yPercent: 110,
        duration: 1.1,
        ease: 'mass',
        stagger: { each: 0.026 },
        delay: 0.15,
      })
      gsap.from('[data-hero-meta]', {
        opacity: 0,
        y: 14,
        duration: 0.9,
        ease: 'mass',
        delay: 0.75,
        stagger: 0.08,
      })
      gsap.to('[data-buybar]', {
        yPercent: 0,
        overwrite: 'auto',
        duration: 0.7,
        ease: 'mass',
        scrollTrigger: {
          trigger: '[data-after-hero]',
          start: 'top 85%',
          toggleActions: 'play none none reverse',
        },
      })
      gsap.to('[data-hero]', {
        opacity: 0,
        yPercent: -6,
        ease: 'none',
        scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: '70% top', scrub: true },
      })
      gsap.utils.toArray<HTMLElement>('[data-rise]').forEach((el) => {
        gsap.from(el, {
          y: 26,
          opacity: 0,
          duration: 1,
          ease: 'mass',
          scrollTrigger: { trigger: el, start: 'top 88%' },
        })
      })
      return () => split.revert()
    }, root)
    return () => ctx.revert()
  }, [reduced])

  return (
    <div ref={root} className="relative bg-[#0a0908] text-[#efe9e1]">
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(115% 62% at 50% 26%, #26221c 0%, #14120f 42%, #0a0908 78%)',
        }}
      />
      <div className="pointer-events-none fixed inset-0 z-0">
        {use3D ? (
          <Suspense fallback={<Poster />}>
            <Canvas
              frameloop={loop}
              dpr={dprCap()}
              gl={{ antialias: true, powerPreference: 'high-performance' }}
              camera={{ fov: 32, position: [0, 0.05, 8.6], near: 0.1, far: 40 }}
            >
              <Headphones spin={spin} progress={progress} />
            </Canvas>
          </Suspense>
        ) : (
          <Poster />
        )}
      </div>

      <div
        ref={pad}
        aria-hidden
        className="fixed inset-x-0 top-[13dvh] z-20 h-[58dvh]"
        style={{ touchAction: 'pan-y' }}
      />

      <div
        className="pointer-events-none fixed inset-0 z-[25]"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,9,8,0.6) 0%, rgba(10,9,8,0) 15%, rgba(10,9,8,0) 30%, rgba(10,9,8,0.55) 56%, rgba(10,9,8,0.94) 100%)',
        }}
      />

      <div
        className="pointer-events-none fixed inset-0 z-[45] opacity-[0.055] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <div className="relative z-30">
        <Header bag={bag} bagChip={bagChip} />
        <Hero hinted={hinted} readout={readout} dial={dial} />
        <span data-after-hero />
        <SpecSection face={face} spin={spin} />
        <CupSection />
        <BandSection />
        <PadSection />
        <SpecSheet />
        <BuySection />
      </div>

      <BuyBar onAdd={onAdd} />
    </div>
  )
}

function Header({ bag, bagChip }: { bag: number; bagChip: React.RefObject<HTMLSpanElement> }) {
  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 pb-6 pt-[calc(0.9rem+var(--safe-t))]"
      style={{
        paddingLeft: 'calc(1.25rem + var(--safe-l))',
        paddingRight: 'calc(1.25rem + var(--safe-r))',
        background:
          'linear-gradient(180deg, #0a0908 0%, #0a0908 42%, rgba(10,9,8,0.72) 66%, rgba(10,9,8,0) 100%)',
      }}
    >
      <Link
        to="/"
        className="pointer-events-auto -m-3 flex min-h-[44px] min-w-[44px] items-center p-3 font-mono text-[11px] tracking-[0.28em]"
      >
        KILN
      </Link>
      <span className="flex items-center gap-2 font-mono text-[10px] tracking-[0.24em] text-white/45">
        BAG
        <span
          ref={bagChip}
          className={`grid h-6 min-w-6 place-items-center px-1 text-[11px] tabular-nums ${
            bag > 0 ? 'bg-[#ff4a1c] text-[#0a0908]' : 'border border-white/20 text-white/45'
          }`}
        >
          {bag}
        </span>
      </span>
    </header>
  )
}

function Hero({
  hinted,
  readout,
  dial,
}: {
  hinted: boolean
  readout: React.RefObject<HTMLSpanElement>
  dial: React.RefObject<SVGCircleElement>
}) {
  return (
    <section
      data-hero
      className="relative flex min-h-[100dvh] flex-col justify-end px-5 pb-[calc(6.5rem+var(--safe-b))]"
    >
      <div
        data-hero-meta
        className="pointer-events-none absolute inset-x-5 top-[calc(3.6rem+var(--safe-t))] flex items-center gap-3"
      >
        <span className="h-px w-8 bg-[#ff4a1c]" />
        <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-white/55">
          Closed back, wired, one size
        </span>
      </div>

      <div className="pointer-events-none">
        <h1 className="font-display leading-[0.8] tracking-[-0.045em]">
          <span className="block overflow-hidden">
            <span data-hero-line className="block text-[23vw] opacity-0 sm:text-[104px]">
              HEAD
            </span>
          </span>
          <span className="block overflow-hidden">
            <span data-hero-line className="block text-[15.6vw] opacity-0 sm:text-[70px]">
              PHONES
            </span>
          </span>
          <span className="block overflow-hidden">
            <span data-hero-line className="block text-[23vw] text-[#ff4a1c] opacity-0 sm:text-[104px]">
              01
            </span>
          </span>
        </h1>

        <p data-hero-meta className="mt-6 max-w-[30ch] text-[15px] leading-[1.5] text-white/60">
          A cable, two cups and a band. Nothing pairs, nothing updates, nothing
          asks you to sign in.
        </p>
      </div>

      <div
        data-hero-meta
        className="pointer-events-none mt-8 flex items-center gap-3 font-mono text-[11px] tracking-[0.2em] text-white/45"
      >
        <svg viewBox="0 0 34 34" className="h-[34px] w-[34px] shrink-0">
          <circle cx="17" cy="17" r="15.5" fill="none" stroke="rgba(255,255,255,0.16)" />
          <circle
            ref={dial}
            cx="17"
            cy="1.5"
            r="2.4"
            fill="#ff4a1c"
            style={{ transformOrigin: '17px 17px' }}
          />
        </svg>
        <span>
          <span ref={readout}>000</span>°
        </span>
        <span className={`transition-opacity duration-500 ${hinted ? 'opacity-0' : 'opacity-100'}`}>
          — drag to turn them
        </span>
      </div>
    </section>
  )
}

function SpecSection({ face, spin }: { face: number; spin: Spin }) {
  const f = FACES[face]
  return (
    <section className="relative min-h-[230dvh] px-5">
      <div className="sticky top-0 flex h-[100dvh] flex-col justify-end pb-[calc(6rem+var(--safe-b))]">
        <div key={face} className="animate-[swap_.5s_ease-out]">
          <p className="font-mono text-[11px] tracking-[0.3em] text-[#ff4a1c]">{f.tag}</p>
          <h2 className="mt-3 font-display text-[12vw] leading-[0.92] tracking-[-0.035em] sm:text-[54px]">
            {f.title}
          </h2>
          <p className="mt-4 max-w-[34ch] text-[15px] leading-[1.55] text-white/65">{f.body}</p>
          <dl className="mt-6 flex gap-8">
            {f.stats.map(([v, k]) => (
              <div key={k}>
                <dt className="font-display text-2xl tracking-tight">{v}</dt>
                <dd className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">{k}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-7 flex items-center gap-2">
          <FaceBtn label="Turn to previous face" onClick={() => nudge(spin, -1)}>
            <path d="M14 5 L7 12 L14 19" />
          </FaceBtn>
          <FaceBtn label="Turn to next face" onClick={() => nudge(spin, 1)}>
            <path d="M10 5 L17 12 L10 19" />
          </FaceBtn>
          <div className="ms-2 flex gap-1.5" aria-hidden>
            {FACES.map((_, i) => (
              <span
                key={i}
                className={`h-[3px] w-6 transition-colors duration-300 ${
                  i === face ? 'bg-[#ff4a1c]' : 'bg-white/18'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
      <style>{`@keyframes swap{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}`}</style>
    </section>
  )
}

function FaceBtn({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid h-11 w-11 place-items-center border border-white/15 text-white/70 transition-colors duration-150 active:border-[#ff4a1c] active:bg-[#ff4a1c] active:text-[#0a0908]"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
        {children}
      </svg>
    </button>
  )
}

function Panel({
  kicker,
  title,
  body,
  align = 'start',
}: {
  kicker: string
  title: React.ReactNode
  body: string
  align?: 'start' | 'end'
}) {
  return (
    <section className="relative flex min-h-[100dvh] flex-col justify-end px-5 pb-[calc(7rem+var(--safe-b))]">
      <div
        data-rise
        className={align === 'end' ? 'ms-auto max-w-[30ch] text-end' : 'max-w-[32ch]'}
      >
        <p className="font-mono text-[11px] tracking-[0.3em] text-white/40">{kicker}</p>
        <h2 className="mt-3 font-display text-[12vw] leading-[0.92] tracking-[-0.035em] sm:text-[52px]">
          {title}
        </h2>
        <p className="mt-4 text-[15px] leading-[1.55] text-white/65">{body}</p>
      </div>
    </section>
  )
}

function CupSection() {
  return (
    <Panel
      kicker="CLOSE"
      align="end"
      title={
        <>
          Turned, not
          <br />
          moulded
        </>
      }
      body="The outer disc is cut from bar stock on a lathe, then bead-blasted. A moulded cup costs four pounds less and rings like a bell."
    />
  )
}

function BandSection() {
  return (
    <Panel
      kicker="OVERHEAD"
      title={
        <>
          Weight you
          <br />
          stop noticing
        </>
      }
      body="284 grams for the pair, and the crown spreads it over 90 millimetres of your scalp. The number that matters is not the mass, it is the pressure."
    />
  )
}

function PadSection() {
  return (
    <Panel
      kicker="CONTACT"
      align="end"
      title={
        <>
          The part
          <br />
          that dies
        </>
      }
      body="Foam collapses. Everyone's does. These come off with a twist and the replacements are stocked for ten years, not until the next model."
    />
  )
}

function SpecSheet() {
  return (
    <section className="relative bg-[#0a0908] px-5 pb-[10dvh] pt-[12dvh]">
      <div
        className="pointer-events-none absolute inset-x-0 -top-[14dvh] h-[14dvh]"
        style={{ background: 'linear-gradient(180deg, rgba(10,9,8,0) 0%, #0a0908 100%)' }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 -bottom-[14dvh] h-[14dvh]"
        style={{ background: 'linear-gradient(0deg, rgba(10,9,8,0) 0%, #0a0908 100%)' }}
      />
      <p data-rise className="font-mono text-[11px] tracking-[0.3em] text-white/40">
        THE WHOLE SHEET
      </p>
      <ul className="mt-6 border-t border-white/10 font-mono text-[12px]">
        {[
          ['Driver', '40 mm, paper composite'],
          ['Impedance', '32 Ω'],
          ['Sensitivity', '104 dB / mW'],
          ['Mass', '284 g, pair, no cable'],
          ['Cable', '1.4 m, 3.5 mm, detachable'],
          ['Pads', 'Slow-recovery foam, £24'],
          ['Finish', 'Bead-blast, clear anodised'],
          ['Warranty', 'Five years, parts stocked ten'],
        ].map(([k, v]) => (
          <li
            key={k}
            data-rise
            className="flex min-h-[52px] items-center justify-between gap-4 border-b border-white/10 py-3"
          >
            <span className="uppercase tracking-[0.18em] text-white/40">{k}</span>
            <span className="text-end text-white/85">{v}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function BuySection() {
  return (
    <section className="relative flex min-h-[100dvh] flex-col justify-end px-5 pb-[calc(10rem+var(--safe-b))]">
      <div data-rise>
        <p className="font-mono text-[11px] tracking-[0.3em] text-[#ff4a1c]">IN STOCK — 40</p>
        <h2 className="mt-3 font-display text-[17vw] leading-[0.85] tracking-[-0.05em] sm:text-[76px]">
          Put them
          <br />
          on
        </h2>
        <p className="mt-5 max-w-[32ch] text-[15px] leading-[1.55] text-white/65">
          Ships flat in a card box. Thirty days to send them back, we pay the
          freight both ways.
        </p>
      </div>
    </section>
  )
}

function BuyBar({ onAdd }: { onAdd: (n: number) => void }) {
  return (
    <div
      data-buybar
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0a0908] px-4 pb-[calc(0.75rem+var(--safe-b))] pt-3"
      style={{ paddingLeft: 'calc(1rem + var(--safe-l))', paddingRight: 'calc(1rem + var(--safe-r))' }}
    >
      <SlideToAdd price={PRICE} onAdd={onAdd} />
    </div>
  )
}
