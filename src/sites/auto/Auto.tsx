import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Wheel from './Wheel'
import { FINISHES } from './finishes'
import { useSmoothScroll, useScrollTriggerCleanup } from '../../lib/smooth'
import { canRender3D, dprCap, perfTier, prefersReducedMotion } from '../../lib/device'
import { Cursor, Faq, Footer, Header, Marquee, Reviews, Stats } from '../../ui/Chrome'
import { Photo, PhotoBand, PhotoCredits, usePhoto } from '../../ui/Photo'
import type { Theme } from '../../ui/theme'

gsap.registerPlugin(ScrollTrigger, SplitText)

const SHOP = '#121315'
const LIGHT = '#e7e9ec'

const T: Theme = {
  bg: SHOP,
  panel: '#191b1e',
  ink: LIGHT,
  dim: 'rgba(231,233,236,0.66)',
  line: 'rgba(231,233,236,0.16)',
  accent: '#ff5a3c',
  accentInk: '#121315',
  display: "'Saira Condensed', sans-serif",
  body: "'Archivo', sans-serif",
  mono: "'JetBrains Mono', monospace",
  caps: true,
}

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
  const hasCar = usePhoto('car/hero.jpg')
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
      {/* If a real car photograph exists it becomes the room the wheel sits in.
          The wheel stays 3D because the wheel is the thing you configure. */}
      {hasCar && (
        <div className="pointer-events-none fixed inset-0 z-0">
          <Photo
            src="car/hero.jpg"
            alt="The car these are fitted to"
            t={T}
            ratio="auto"
            grade={0.3}
            parallax={0}
            className="h-full w-full"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(18,19,21,0.86) 0%, rgba(18,19,21,0.3) 34%, rgba(18,19,21,0.55) 66%, #121315 100%)',
            }}
          />
        </div>
      )}

      <div className="pointer-events-none fixed inset-0 z-0">
        {use3D ? (
          <Suspense fallback={<StillWheel accent={f.accent} />}>
            <Canvas
              frameloop={loop}
              dpr={dprCap()}
              gl={{ antialias: true, powerPreference: 'high-performance' }}
              camera={{ fov: 40, position: [-9.8, 2.35, 9.6], near: 0.1, far: 90 }}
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

      <Cursor t={T} />

      <Header
        t={T}
        ease="torque"
        brand={
          <span
            className="text-[15px] font-black uppercase tracking-[0.24em]"
            style={{ fontFamily: "'Saira Condensed', sans-serif" }}
          >
            Torque
          </span>
        }
        nav={[
          { label: 'The wheel', href: '#', meta: '20 in' },
          { label: 'Finishes', href: '#', meta: 'Five' },
          { label: 'Fitment', href: '#' },
          { label: 'Forging', href: '#' },
          { label: 'Dealers', href: '#', meta: '34' },
          { label: 'Configure', href: '#' },
        ]}
        right={
          <span
            className="px-2 font-mono text-[10px] uppercase tracking-[0.22em] transition-colors duration-300"
            style={{ color: f.accent }}
          >
            {f.code}
          </span>
        }
      />

      <div className="relative z-30">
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

        <div className="relative z-40" style={{ background: SHOP }}>
          <Marquee
            t={T}
            items={[
              '8,000 tonnes',
              'Forged monobloc',
              '1.4 M fatigue cycles',
              'Nine week build',
              'TÜV approved',
              'One part number',
            ]}
            speed={54}
          />
        </div>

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

        <Stats
          t={T}
          title="The numbers that matter"
          items={[
            ['8.4', 'kg', 'Per wheel, 20 x 9.5. A cast wheel this size is eleven.'],
            ['1.4', 'M', 'Cornering fatigue cycles before the test was stopped, not failed.'],
            ['9', 'wks', 'From order to crate. Forging is booked in batches, not held in stock.'],
            ['34', 'fitters', 'Dealers who will mount and balance these without arguing about it.'],
          ]}
        />

        <PhotoBand
          src="car/detail.jpg"
          alt="Fitted"
          t={T}
          kicker="Fitted"
          title="On the car"
          body="Thirty four dealers will mount and balance these without arguing about it. Send us the model, year and brake package and we will name the two nearest you."
        />

        <Reviews
          t={T}
          title="From owners"
          score="4.9"
          count="207 sets"
          items={[
            { who: 'D. Marchetti', where: 'Set of four, 2 years', stars: 5, body: 'Kerbed one on a Tuesday. They refinished it in Satin bronze and it matches the other three exactly.' },
            { who: 'P. Oyelaran', where: 'Set of four, 8 months', stars: 5, body: 'The flake in Ember is not a photograph trick. It moves when you walk past it.' },
            { who: 'T. Kaminski', where: 'Set of four, 3 years', stars: 5, body: 'Unsprung weight dropped 10 kg across the car and the ride got better, not worse.' },
            { who: 'A. Beaumont', where: 'Set of four, 1 year', stars: 4, body: 'Nine weeks meant ten. They told me at week seven rather than letting me find out.' },
          ]}
        />

        <Faq
          t={T}
          title="Fitment and finish"
          items={[
            ['Will they fit my car?', 'Tell us the model, year and brake package and we will confirm or refuse. We would rather lose the sale than sell you a wheel that fouls a caliper.'],
            ['Can I mix finishes?', 'No. Four wheels, one finish. Two sprays from different batches never match under sodium light and you would see it.'],
            ['What happens if I kerb one?', 'Send it back. Refinishing is £180 a wheel including the return freight, and it comes back from the same booth as the original.'],
            ['Is Satin bronze fragile?', 'It has no clearcoat, so it marks more easily than the others and it patinates. That is the trade you are making.'],
            ['Do they come with TPMS?', 'Sensors are fitted if you send us yours, or we supply new ones at cost. The valve is a straight metal stem either way.'],
            ['Why only 20 inch?', 'Because one part number means one die, one test programme and one stock of blanks. Two sizes would double all three and improve nothing.'],
          ]}
        />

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

      <Footer
        t={T}
        wordmark="Torque"
        blurb="One forged monobloc in five finishes. We will not sell you a set that does not fit the car you told us about."
        cols={[
          { title: 'Wheels', items: ['The wheel', 'Finishes', 'Centre caps', 'Lug kit', 'TPMS'] },
          { title: 'Fitment', items: ['Check my car', 'Offsets', 'Brake clearance', 'Dealers'] },
          { title: 'Making', items: ['Forging', 'Machining', 'The paint shop', 'Testing'] },
          { title: 'Owning', items: ['Refinishing', 'Warranty', 'Care', 'Shipping'] },
        ]}
        socials={['Instagram', 'YouTube', 'Dealers', 'Trade enquiries']}
        legal={['© 2026 Torque Forged', 'TÜV 4471-A', 'Privacy', 'Terms', 'Warranty terms']}
        newsletterLabel="We email when a finish is added or retired"
        newsletterCta="Notify"
        extra={<PhotoCredits t={T} prefix="car/" />}
      />

      <div
        className="fixed inset-x-0 bottom-0 z-[50] px-4 pb-[calc(0.9rem+var(--safe-b))] pt-3"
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
