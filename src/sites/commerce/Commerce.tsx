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
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Headphones from './Headphones'
import Poster from './Poster'
import SlideToAdd from './SlideToAdd'
import { createSpin, useSpinDrag, nudge, type Spin } from './spin'
import { useSmoothScroll, useScrollTriggerCleanup } from '../../lib/smooth'
import { canRender3D, dprCap, perfTier, prefersReducedMotion } from '../../lib/device'
import { Cursor, Faq, Footer, Header, Marquee, Reviews, Stats } from '../../ui/Chrome'
import { PhotoBand, PhotoCredits } from '../../ui/Photo'
import type { Theme } from '../../ui/theme'

gsap.registerPlugin(ScrollTrigger, SplitText)

const PRICE = '£349'

const T: Theme = {
  bg: '#0a0908',
  panel: '#131110',
  ink: '#efe9e1',
  dim: 'rgba(239,233,225,0.62)',
  line: 'rgba(239,233,225,0.14)',
  accent: '#ff4a1c',
  accentInk: '#0a0908',
  display: "'Archivo Black', sans-serif",
  body: "'Archivo', sans-serif",
  mono: "'JetBrains Mono', monospace",
  caps: true,
}

const NAV = [
  { label: 'Headphones', href: '#', meta: '1 model' },
  { label: 'Pads', href: '#', meta: '£24' },
  { label: 'Cables', href: '#', meta: '£19' },
  { label: 'Repairs', href: '#', meta: 'Any age' },
  { label: 'The workshop', href: '#' },
  { label: 'Stockists', href: '#', meta: '11' },
]

/** Three colourways. Changing one repaints the object, not a swatch image. */
const LOOKS = [
  { key: 'Charcoal', shell: '#2b2724', pad: '#16130f', hex: '#2b2724', stock: 'In stock' },
  { key: 'Bone', shell: '#cfc6b4', pad: '#3b342a', hex: '#cfc6b4', stock: 'In stock' },
  { key: 'Oxblood', shell: '#4a1c18', pad: '#20100e', hex: '#4a1c18', stock: '3 left' },
]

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
  const [look, setLook] = useState(0)
  const [loop, setLoop] = useState<'always' | 'never'>('always')
  const paint = useMemo(() => ({ shell: LOOKS[0].shell, pad: LOOKS[0].pad }), [])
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
              <Headphones spin={spin} progress={progress} paint={paint} />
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

      <Cursor t={T} />

      <Header
        t={T}
        ease="mass"
        brand={<span className="font-mono text-[11px] tracking-[0.28em]">KILN</span>}
        nav={NAV}
        right={<BagChip bag={bag} chip={bagChip} />}
      />

      <div className="relative z-30">
        <Hero hinted={hinted} readout={readout} dial={dial} />
        <span data-after-hero />
        <SpecSection face={face} spin={spin} />
        <div className="relative z-40" style={{ background: T.bg }}>
          <Marquee
            t={T}
            items={[
              'Five year warranty',
              'Pads stocked ten years',
              'Repaired, not replaced',
              'Free returns, both ways',
              'Made in cell three',
              'No app, no account',
            ]}
          />
        </div>
        <CupSection />
        <BandSection />
        <PadSection />
        <Stats
          t={T}
          title="Measured, not claimed"
          items={[
            ['284', 'g', 'The pair, without the cable. Weighed, not estimated.'],
            ['3.1', 'N', 'Clamp at the head. Measured on a jig, every batch.'],
            ['104', 'dB', 'Sensitivity per milliwatt. Loud enough off a laptop.'],
            ['11', 'yr', 'Oldest pair still in service, still on original drivers.'],
          ]}
        />
        <SpecSheet />
        <LookSection look={look} setLook={setLook} paint={paint} />
        <PhotoBand
          src="commerce/desk.jpg"
          alt="In use"
          t={T}
          kicker="In use"
          title="Where they end up"
          body="On a desk, plugged in, for eight hours at a time. That is the whole use case and everything about them was decided by it."
        />

        <Reviews
          t={T}
          title="What people wrote back"
          score="4.8"
          count="612 reviews"
          items={[
            {
              who: 'M. Okonkwo',
              where: 'Owned 2 years',
              stars: 5,
              body: 'I replaced the pads once, in about four seconds, on a train. That is the whole review.',
            },
            {
              who: 'J. Halvorsen',
              where: 'Owned 8 months',
              stars: 5,
              body: 'Heavier than I expected and then I stopped noticing them by the second hour.',
            },
            {
              who: 'R. Baptiste',
              where: 'Owned 3 years',
              stars: 4,
              body: 'The cable frayed at the plug in year two. They sent a new one for nineteen pounds, no argument.',
            },
            {
              who: 'S. Fenwick',
              where: 'Owned 1 year',
              stars: 5,
              body: 'Nothing to pair, nothing to charge, nothing to update. I forgot that was an option.',
            },
          ]}
        />
        <Faq
          t={T}
          title="Before you ask"
          items={[
            ['Do they fold?', 'No. A hinge is the first thing to break on a pair of headphones, so there is not one. They lie flat in the box and flat in a bag.'],
            ['Is there a wireless version?', 'No, and there is not one planned. A battery has a five year life and this has a five year warranty, which would be an odd thing to sell you.'],
            ['What fits the cable?', 'Any 3.5 mm jack at both ends. Ours is 1.4 m. If you want a longer one we sell 3 m, or you can buy anyone else’s.'],
            ['How do I replace the pads?', 'Twist the pad anticlockwise about fifteen degrees and it comes off in your hand. The new one clicks in. No tool, no glue.'],
            ['Will you repair them after the warranty?', 'Yes, at cost plus postage, for as long as we hold the parts. We commit to ten years from the last unit sold.'],
            ['Where do they ship from?', 'One workshop in Sheffield. Two to four days in the UK, five to nine everywhere else, tracked.'],
          ]}
        />
        <BuySection />
      </div>

      <Footer
        t={T}
        wordmark="KILN"
        blurb="One workshop, one model, eleven people. We would rather sell you a pad than a new pair."
        cols={[
          { title: 'Shop', items: ['Headphones 01', 'Ear pads', 'Cables', 'Case', 'Gift card'] },
          { title: 'Support', items: ['Repairs', 'Warranty', 'Returns', 'Shipping', 'Contact'] },
          { title: 'Workshop', items: ['How they are made', 'Materials', 'Cell three', 'Careers'] },
          { title: 'More', items: ['Stockists', 'Trade', 'Press', 'Journal'] },
        ]}
        socials={['Instagram', 'YouTube', 'Reddit', 'Newsletter']}
        legal={['© 2026 Kiln Audio', 'Privacy', 'Terms', 'Cookies', 'Accessibility', 'VAT GB 442 8871 03']}
        newsletterLabel="One email when something changes. Not often."
        newsletterCta="Sign up"
        extra={<PhotoCredits t={T} prefix="commerce/" />}
      />

      <BuyBar onAdd={onAdd} look={LOOKS[look].key} />
    </div>
  )
}

function BagChip({ bag, chip }: { bag: number; chip: React.RefObject<HTMLSpanElement> }) {
  return (
    <button
      type="button"
      aria-label={`Bag, ${bag} item${bag === 1 ? '' : 's'}`}
      className="flex min-h-[44px] items-center gap-2 px-2 font-mono text-[10px] tracking-[0.24em] text-white/50"
    >
      BAG
      <span
        ref={chip}
        className={`grid h-6 min-w-6 place-items-center px-1 text-[11px] tabular-nums ${
          bag > 0 ? 'bg-[#ff4a1c] text-[#0a0908]' : 'border border-white/20 text-white/45'
        }`}
      >
        {bag}
      </span>
    </button>
  )
}

/** Colourways. Tapping one repaints the object in the scene, so what you are
 *  choosing is the thing itself and not a photograph of a different unit. */
function LookSection({
  look,
  setLook,
  paint,
}: {
  look: number
  setLook: (n: number) => void
  paint: { shell: string; pad: string }
}) {
  return (
    <section className="relative z-40 px-5 py-14" style={{ background: T.bg }}>
      <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-white/45">
        Three colourways
      </p>
      <h2 className="mt-3 font-display text-[13vw] leading-[0.9] tracking-[-0.04em] sm:text-[54px]">
        Pick a<br />
        finish
      </h2>
      <p className="mt-4 max-w-[34ch] text-[15px] leading-[1.6] text-white/65">
        Same shell, same driver, three sprays. Tap one and the pair above changes,
        because that is the pair we will put in the box.
      </p>

      <ul className="mt-7 flex gap-3">
        {LOOKS.map((l, i) => (
          <li key={l.key} className="flex-1">
            <button
              type="button"
              aria-pressed={i === look}
              onClick={() => {
                setLook(i)
                paint.shell = l.shell
                paint.pad = l.pad
                if (navigator.vibrate) navigator.vibrate(6)
              }}
              className="group w-full"
            >
              <span
                className="block h-16 w-full transition-transform duration-300 group-active:scale-[0.97]"
                style={{
                  background: l.hex,
                  outline: i === look ? `2px solid ${T.accent}` : `1px solid ${T.line}`,
                  outlineOffset: i === look ? 3 : 0,
                }}
              />
              <span className="mt-3 block text-[13px]">{l.key}</span>
              <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
                {l.stock}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dl className="mt-9 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-white/12 pt-6 font-mono text-[12px]">
        {[
          ['Ships', 'Two to four days, UK'],
          ['Returns', 'Thirty days, we pay'],
          ['Warranty', 'Five years, parts ten'],
          ['Payment', 'Card, Apple Pay, bank'],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="uppercase tracking-[0.18em] text-white/40">{k}</dt>
            <dd className="mt-1 text-white/85">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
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

function BuyBar({ onAdd, look }: { onAdd: (n: number) => void; look: string }) {
  return (
    <div
      data-buybar
      className="fixed inset-x-0 bottom-0 z-[50] border-t border-white/10 bg-[#0a0908] px-4 pb-[calc(0.75rem+var(--safe-b))] pt-2.5"
      style={{ paddingLeft: 'calc(1rem + var(--safe-l))', paddingRight: 'calc(1rem + var(--safe-r))' }}
    >
      <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-white/45">
        <span>Headphones 01 — {look}</span>
        <span>Free returns</span>
      </div>
      <SlideToAdd price={PRICE} onAdd={onAdd} />
    </div>
  )
}
