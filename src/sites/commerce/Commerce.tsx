import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Monolith from './Monolith'
import Poster from './Poster'
import { createSpin, useSpinDrag, nudge } from './spin'
import { useSmoothScroll, useScrollTriggerCleanup } from '../../lib/smooth'
import { canRender3D, dprCap, perfTier, prefersReducedMotion } from '../../lib/device'

gsap.registerPlugin(ScrollTrigger, SplitText)

const FACES = [
  {
    tag: 'FACE 01 / FRONT',
    title: 'Acoustic plate',
    body: 'Perforated aluminium, ceramic-filled. The panel is dead: nothing on it rings back at the driver.',
    stats: [
      ['148', 'perforations'],
      ['0.9 mm', 'wall'],
    ],
  },
  {
    tag: 'FACE 02 / FLANK',
    title: 'Thermal flank',
    body: 'Nine passive vents cut straight through the billet. The amplifier has never been measured throttling.',
    stats: [
      ['9', 'vents'],
      ['41 °C', 'peak'],
    ],
  },
  {
    tag: 'FACE 03 / REAR',
    title: 'Port and inlay',
    body: 'Tuned to 41 Hz. The disc is not a badge, it is 340 grams of ceramic sitting where the cabinet wants to move.',
    stats: [
      ['41 Hz', 'tuning'],
      ['340 g', 'inlay'],
    ],
  },
  {
    tag: 'FACE 04 / CONTROL',
    title: 'Level wheel',
    body: 'One control on the whole object. Twenty-six machined detents, no screen, no app, no pairing ritual.',
    stats: [
      ['26', 'detents'],
      ['1', 'control'],
    ],
  },
]

export default function Commerce() {
  const spin = useMemo(() => createSpin(), [])
  const progress = useMemo(() => ({ p: 0 }), [])
  const [face, setFace] = useState(0)
  const [hinted, setHinted] = useState(false)
  const [loop, setLoop] = useState<'always' | 'never'>('always')
  const reduced = prefersReducedMotion()
  const use3D = canRender3D() && perfTier() !== 'low'

  const root = useRef<HTMLDivElement>(null)
  const readout = useRef<HTMLSpanElement>(null)
  const dial = useRef<SVGCircleElement>(null)

  useSmoothScroll()
  useScrollTriggerCleanup()

  if (import.meta.env.DEV) {
    ;(window as unknown as Record<string, unknown>).__dbg = { spin, progress }
  }

  const onFirstDrag = useCallback(() => setHinted(true), [])
  const pad = useSpinDrag(spin, onFirstDrag)

  // Face + readout are driven straight off the physics object. Only a face
  // change costs a React render; the degree readout writes to the DOM.
  useEffect(() => {
    let raf = 0
    let last = -1
    const loop = () => {
      raf = requestAnimationFrame(loop)
      const deg = ((((spin.angle * 180) / Math.PI) % 360) + 360) % 360
      if (readout.current) readout.current.textContent = deg.toFixed(0).padStart(3, '0')
      if (dial.current) dial.current.style.transform = `rotate(${deg}deg)`
      if (spin.face !== last) {
        last = spin.face
        setFace(spin.face)
      }
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [spin])

  // Nothing renders while the tab is in the background.
  useEffect(() => {
    const onVis = () => setLoop(document.hidden ? 'never' : 'always')
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  // Scroll -> camera depth. One scrub for the whole document.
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

  // Hero type + reveals
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      // The still version has to be complete on its own, so visibility is
      // restored before any decision about motion.
      gsap.set('[data-hero-line]', { opacity: 1 })
      if (reduced) return
      gsap.set('[data-buybar]', { yPercent: 100 })
      const split = new SplitText('[data-hero-line]', { type: 'chars' })
      gsap.from(split.chars, {
        yPercent: 110,
        duration: 1.1,
        ease: 'mass',
        stagger: { each: 0.026, from: 'start' },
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
        scrollTrigger: { trigger: '[data-after-hero]', start: 'top 85%', toggleActions: 'play none none reverse' },
      })
      // hero clears out before it can slide under the fixed header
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
      {/* ---- object layer ---- */}
      {/* light well the object sits in, so it is lit by the page, not floating in void */}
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
              camera={{ fov: 32, position: [0, 0, 6.6], near: 0.1, far: 40 }}
            >
              <Monolith spin={spin} progress={progress} />
            </Canvas>
          </Suspense>
        ) : (
          <Poster />
        )}
      </div>

      {/* ---- drag pad: horizontal spins the object, vertical still scrolls ---- */}
      <div
        ref={pad}
        aria-hidden
        className="fixed inset-x-0 top-[14dvh] z-20 h-[58dvh]"
        style={{ touchAction: 'pan-y' }}
      />

      {/* ---- reading scrim: the object passes under the copy at every scroll
           station, so the copy carries its own contrast floor ---- */}
      <div
        className="pointer-events-none fixed inset-0 z-[25]"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,9,8,0.6) 0%, rgba(10,9,8,0) 15%, rgba(10,9,8,0) 30%, rgba(10,9,8,0.55) 56%, rgba(10,9,8,0.94) 100%)',
        }}
      />

      {/* ---- grain ---- */}
      <div
        className="pointer-events-none fixed inset-0 z-[45] opacity-[0.055] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      {/* ---- content ---- */}
      <div className="relative z-30">
        <Header />
        <Hero hinted={hinted} readout={readout} dial={dial} />
        <span data-after-hero />
        <SpecSection face={face} spin={spin} />
        <NearSection />
        <PassSection />
        <SpecSheet />
        <BuySection />
      </div>

      <BuyBar />
    </div>
  )
}

function Header() {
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
        className="pointer-events-auto -m-3 flex min-h-[44px] min-w-[44px] items-center p-3 font-mono text-[11px] tracking-[0.28em] text-[#efe9e1]"
      >
        KILN
      </Link>
      <span className="font-mono text-[10px] tracking-[0.24em] text-white/40">01 / 01</span>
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
          Shelf speaker, one unit
        </span>
      </div>

      <div className="pointer-events-none">
        <h1 className="font-display leading-[0.8] tracking-[-0.045em]">
          <span className="block overflow-hidden">
            <span data-hero-line className="block text-[23vw] opacity-0 sm:text-[104px]">
              MONO
            </span>
          </span>
          <span className="block overflow-hidden">
            <span data-hero-line className="block text-[23vw] opacity-0 sm:text-[104px]">
              LITH
            </span>
          </span>
          <span className="block overflow-hidden">
            <span
              data-hero-line
              className="block text-[23vw] text-[#ff4a1c] opacity-0 sm:text-[104px]"
            >
              01
            </span>
          </span>
        </h1>

        <p
          data-hero-meta
          className="mt-6 max-w-[30ch] text-[15px] leading-[1.5] text-white/60"
        >
          Machined from one billet, filled with ceramic, tuned once and never
          updated over the air.
        </p>
      </div>

      {/* rotation instrument — sits in the thumb band, reads the live physics */}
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
        <span
          className={`transition-opacity duration-500 ${hinted ? 'opacity-0' : 'opacity-100'}`}
        >
          — drag the object
        </span>
      </div>
    </section>
  )
}

function SpecSection({ face, spin }: { face: number; spin: ReturnType<typeof createSpin> }) {
  const f = FACES[face]
  return (
    <section className="relative min-h-[210dvh] px-5">
      {/* one viewport tall and bottom-aligned: the copy never drifts up into
          the object, whatever the object is doing */}
      <div className="sticky top-0 flex h-[100dvh] flex-col justify-end pb-[calc(6rem+var(--safe-b))]">
        <div key={face} className="animate-[swap_.5s_ease-out]">
          <p className="font-mono text-[11px] tracking-[0.3em] text-[#ff4a1c]">{f.tag}</p>
          <h2 className="mt-3 font-display text-[12vw] leading-[0.92] tracking-[-0.035em] sm:text-[54px]">
            {f.title}
          </h2>
          <p className="mt-4 max-w-[34ch] text-[15px] leading-[1.55] text-white/60">{f.body}</p>
          <dl className="mt-6 flex gap-8">
            {f.stats.map(([v, k]) => (
              <div key={k}>
                <dt className="font-display text-2xl tracking-tight">{v}</dt>
                <dd className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">
                  {k}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* touch equivalent for anyone who cannot fling: exact quarter turns */}
        <div className="mt-7 flex items-center gap-2">
          <FaceBtn label="Rotate to previous face" onClick={() => nudge(spin, -1)}>
            <path d="M14 5 L7 12 L14 19" />
          </FaceBtn>
          <FaceBtn label="Rotate to next face" onClick={() => nudge(spin, 1)}>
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

function NearSection() {
  return (
    <section className="relative flex min-h-[100dvh] flex-col justify-end px-5 pb-[calc(7rem+var(--safe-b))]">
      <div data-rise className="ms-auto max-w-[30ch] text-end">
        <p className="font-mono text-[11px] tracking-[0.3em] text-white/40">CLOSE</p>
        <h2 className="mt-3 font-display text-[11vw] leading-[0.95] tracking-[-0.03em] sm:text-[48px]">
          Down to the hole
        </h2>
        <p className="mt-4 text-[15px] leading-[1.55] text-white/60">
          Each perforation is drilled, not punched. Punching work-hardens the rim
          and the rim is what you hear at 8 kHz.
        </p>
      </div>
    </section>
  )
}

function PassSection() {
  return (
    <section className="relative flex min-h-[100dvh] flex-col justify-end px-5 pb-[calc(7rem+var(--safe-b))]">
      <div data-rise className="max-w-[32ch]">
        <p className="font-mono text-[11px] tracking-[0.3em] text-white/40">INSIDE</p>
        <h2 className="mt-3 font-display text-[13vw] leading-[0.9] tracking-[-0.04em] sm:text-[56px]">
          Mass is
          <br />
          the feature
        </h2>
        <p className="mt-4 text-[15px] leading-[1.55] text-white/60">
          4.1 kg for a speaker this size is absurd until you hold one and nothing
          in the enclosure moves except the air.
        </p>
      </div>
    </section>
  )
}

/** The spec sheet is the one flat, opaque moment on the page. After four
 *  screens of a floating object, the material change is the point. */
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
      <ul className="border-t border-white/10 font-mono text-[12px]">
        {[
          ['Mass', '4.1 kg'],
          ['Amplifier', '40 W class-D'],
          ['Input', 'USB-C, optical'],
          ['Finish', 'Bead-blast, clear anodised'],
          ['Made', 'Cell 3, Wednesday runs'],
        ].map(([k, v]) => (
          <li
            key={k}
            data-rise
            className="flex min-h-[52px] items-center justify-between border-b border-white/10 py-3"
          >
            <span className="uppercase tracking-[0.18em] text-white/40">{k}</span>
            <span className="text-white/85">{v}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function BuySection() {
  return (
    <section className="relative flex min-h-[100dvh] flex-col justify-end px-5 pb-[calc(9.5rem+var(--safe-b))]">
      <div data-rise>
        <p className="font-mono text-[11px] tracking-[0.3em] text-[#ff4a1c]">IN STOCK — 12</p>
        <h2 className="mt-3 font-display text-[17vw] leading-[0.85] tracking-[-0.05em] sm:text-[76px]">
          Take one
          <br />
          home
        </h2>
        <p className="mt-5 max-w-[32ch] text-[15px] leading-[1.55] text-white/60">
          Ships in the crate it was measured in. Thirty days to send it back, we
          pay the freight both ways.
        </p>
      </div>
    </section>
  )
}

function BuyBar() {
  return (
    <div
      data-buybar
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0a0908] px-4 pb-[calc(0.75rem+var(--safe-b))] pt-3"
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0">
          <p className="font-display text-xl leading-none tracking-tight">£1,290</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">
            inc. VAT
          </p>
        </div>
        <button
          type="button"
          className="ms-auto min-h-[52px] flex-1 bg-[#ff4a1c] px-6 font-display text-[15px] uppercase tracking-[0.08em] text-[#0a0908] transition-transform duration-100 active:scale-[0.985] active:bg-[#e63d12]"
        >
          Add to bag
        </button>
      </div>
    </div>
  )
}
