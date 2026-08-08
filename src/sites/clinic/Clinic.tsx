import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Breath from './Breath'
import Booking from './Booking'
import { COPY, type Lang } from './copy'
import { useSmoothScroll, useScrollTriggerCleanup } from '../../lib/smooth'
import { canRender3D, dprCap, perfTier, prefersReducedMotion } from '../../lib/device'
import { Cursor, Faq, Footer, Header, Marquee, Reviews, Stats } from '../../ui/Chrome'
import { PhotoBand, PhotoCredits } from '../../ui/Photo'
import type { Theme } from '../../ui/theme'

gsap.registerPlugin(ScrollTrigger)

const INK = '#2a2c27'
const SAGE = '#5d6f58'
const PAPER = '#f6f2e9'

const theme = (lang: Lang): Theme => ({
  bg: PAPER,
  panel: '#fbf8f1',
  ink: INK,
  dim: 'rgba(42,44,39,0.66)',
  line: 'rgba(42,44,39,0.16)',
  accent: SAGE,
  accentInk: PAPER,
  display: lang === 'ar' ? "'IBM Plex Sans Arabic', sans-serif" : "'Fraunces', serif",
  body: "'IBM Plex Sans Arabic', sans-serif",
  mono: lang === 'ar' ? "'IBM Plex Sans Arabic', sans-serif" : "'JetBrains Mono', monospace",
  caps: false,
  dir: lang === 'ar' ? 'rtl' : 'ltr',
})

export default function Clinic() {
  const [lang, setLang] = useState<Lang>('en')
  const [loop, setLoop] = useState<'always' | 'never'>('always')
  const progress = useMemo(() => ({ p: 0 }), [])
  const reduced = prefersReducedMotion()
  const use3D = canRender3D() && perfTier() !== 'low'
  const t = COPY[lang]
  const tk = useMemo(() => theme(lang), [lang])

  const root = useRef<HTMLDivElement>(null)
  const pulse = useRef<HTMLSpanElement>(null)
  const bookRef = useRef<HTMLDivElement>(null)
  const canvasWrap = useRef<HTMLDivElement>(null)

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
        // the form is a presence, not a backdrop: it recedes once the reading
        // starts, so nothing is ever set on top of a saturated field
        if (canvasWrap.current) {
          const f = Math.min(1, Math.max(0, (self.progress - 0.2) / 0.3))
          canvasWrap.current.style.opacity = String(1 - f * 0.86)
        }
      },
    })
    return () => st.kill()
  }, [progress, reduced])

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set('[data-slow]', { opacity: 1 })
      if (reduced) return
      gsap.set('[data-cta]', { yPercent: 130 })
      gsap.from('[data-hero-slow]', {
        opacity: 0,
        y: 20,
        duration: 1.4,
        ease: 'breath',
        stagger: 0.16,
        delay: 0.2,
      })
      gsap.utils.toArray<HTMLElement>('[data-slow]').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 22,
          duration: 1.25,
          ease: 'breath',
          scrollTrigger: { trigger: el, start: 'top 86%' },
        })
      })
      ScrollTrigger.create({
        trigger: '[data-after-hero]',
        start: 'top 80%',
        onEnter: () => gsap.to('[data-cta]', { yPercent: 0, duration: 1.1, ease: 'breath' }),
        onLeaveBack: () => gsap.to('[data-cta]', { yPercent: 130, duration: 0.9, ease: 'breath' }),
      })
      ScrollTrigger.create({
        trigger: bookRef.current!,
        start: 'top 75%',
        onEnter: () => gsap.to('[data-cta]', { yPercent: 130, duration: 0.9, ease: 'breath' }),
        onLeaveBack: () => gsap.to('[data-cta]', { yPercent: 0, duration: 1.1, ease: 'breath' }),
      })
    }, root)
    return () => ctx.revert()
  }, [reduced])

  const onPhase = (v: number) => {
    if (pulse.current) {
      pulse.current.style.transform = `scale(${0.72 + v * 0.5})`
      pulse.current.style.opacity = String(0.4 + v * 0.5)
    }
  }

  return (
    <div
      ref={root}
      dir={t.dir}
      lang={lang}
      className="relative min-h-[100dvh]"
      style={{
        background: PAPER,
        color: INK,
        fontFamily:
          lang === 'ar'
            ? "'IBM Plex Sans Arabic', system-ui, sans-serif"
            : "'IBM Plex Sans Arabic', 'Archivo', system-ui, sans-serif",
      }}
    >
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(120% 70% at 50% 18%, #fdfaf3 0%, #f6f2e9 46%, #ece7d9 100%)',
        }}
      />
      <div ref={canvasWrap} className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[68dvh]">
        {use3D ? (
          <Suspense fallback={null}>
            <Canvas
              frameloop={loop}
              dpr={dprCap()}
              gl={{ antialias: true, alpha: true }}
              camera={{ fov: 32, position: [0.15, 0.1, 5.9] }}
            >
              <Breath progress={progress} onPhase={onPhase} />
            </Canvas>
          </Suspense>
        ) : (
          <StillForm />
        )}
      </div>

      <Cursor t={tk} />

      <Header
        t={tk}
        ease="breath"
        brand={
          <span
            className="text-[17px] tracking-tight"
            style={{ fontFamily: lang === 'ar' ? undefined : "'Fraunces', serif" }}
          >
            {t.brand}
          </span>
        }
        nav={t.nav}
        right={
          <div className="flex items-center">
            {(['en', 'ar'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                aria-pressed={lang === l}
                className={`min-h-[44px] min-w-[40px] font-mono text-[11px] uppercase tracking-[0.2em] transition-colors duration-700 ${
                  lang === l ? 'text-[#2a2c27]' : 'text-[#2a2c27]/35'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        }
      />

      <div className="relative z-20">
        <section className="relative flex min-h-[100dvh] flex-col justify-end px-5 pb-[calc(7rem+var(--safe-b))]">
          <p
            data-hero-slow
            className="absolute inset-x-5 top-[calc(4rem+var(--safe-t))] font-mono text-[11px] uppercase tracking-[0.24em] text-[#2a2c27]/50"
          >
            {t.kicker}
          </p>

          <h1
            data-hero-slow
            className="text-[16vw] leading-[0.95] tracking-[-0.02em] sm:text-[72px]"
            style={{ fontFamily: lang === 'ar' ? undefined : "'Fraunces', serif", fontWeight: 300 }}
          >
            {t.h1a}
            <br />
            <em className="not-italic" style={{ color: SAGE }}>
              {t.h1b}
            </em>
          </h1>
          <p data-hero-slow className="mt-6 max-w-[34ch] text-[15.5px] leading-[1.65] text-[#2a2c27]/70">
            {t.lede}
          </p>
          <div data-hero-slow className="mt-8 flex items-center gap-3">
            <span className="grid h-6 w-6 place-items-center">
              <span
                ref={pulse}
                className="block h-3 w-3 rounded-full"
                style={{ background: SAGE, transition: 'none' }}
              />
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#2a2c27]/50">
              {t.breathLabel}
            </span>
          </div>
        </section>

        <span data-after-hero />

        <Panel k={t.s1k} title={t.s1t} body={t.s1b} lang={lang} />
        <div className="relative z-40" style={{ background: PAPER }}>
          <Marquee t={tk} items={t.marquee} speed={30} />
        </div>
        <Panel k={t.s2k} title={t.s2t} body={t.s2b} lang={lang} align="end" />
        <Stats t={tk} title={t.statsTitle} items={t.stats as [string, string, string][]} />
        <Panel k={t.s3k} title={t.s3t} body={t.s3b} lang={lang} />

        <section ref={bookRef} className="relative px-5 pb-[calc(7rem+var(--safe-b))] pt-[10dvh]">
          <div data-slow>
            <p className="font-mono text-[11px] uppercase tracking-[0.26em]" style={{ color: SAGE }}>
              {t.bookK}
            </p>
            <h2
              className="mt-3 text-[13vw] leading-[1] tracking-[-0.02em] sm:text-[56px]"
              style={{ fontFamily: lang === 'ar' ? undefined : "'Fraunces', serif", fontWeight: 300 }}
            >
              {t.bookT}
            </h2>
            <p className="mt-4 max-w-[34ch] text-[15px] leading-[1.65] text-[#2a2c27]/65">
              {t.bookB}
            </p>
          </div>
          <div data-slow className="mt-8 border border-[#2a2c27]/10 bg-[#fbf8f1] p-5">
            <Booking key={lang} lang={lang} />
          </div>
          <p className="mt-10 font-mono text-[10px] uppercase tracking-[0.22em] text-[#2a2c27]/40">
            {t.footer}
          </p>
        </section>

        <PhotoBand
          src="clinic/room.jpg"
          alt={lang === 'ar' ? 'غرفة الفحص' : 'The consulting room'}
          t={tk}
          kicker={t.s2k}
          title={t.s2t}
          body={t.s2b}
        />

        <Reviews
          t={tk}
          title={t.revTitle}
          score={lang === 'ar' ? '٤٫٩' : '4.9'}
          count={t.revCount}
          items={t.reviews}
        />
        <Faq t={tk} title={t.faqTitle} items={t.faq as [string, string][]} />
      </div>

      <Footer
        t={tk}
        wordmark={t.brand}
        blurb={t.fBlurb}
        cols={t.cols}
        socials={t.socials}
        legal={t.legal}
        newsletterLabel={t.nlLabel}
        newsletterCta={t.nlCta}
        extra={<PhotoCredits t={tk} prefix="clinic/" />}
      />

      <div
        data-cta
        className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(0.9rem+var(--safe-b))] pt-3"
        style={{
          background: 'linear-gradient(0deg, #f6f2e9 62%, rgba(246,242,233,0) 100%)',
          paddingInlineStart: 'calc(1rem + var(--safe-l))',
          paddingInlineEnd: 'calc(1rem + var(--safe-r))',
        }}
      >
        <button
          type="button"
          onClick={() =>
            bookRef.current?.scrollIntoView({
              behavior: prefersReducedMotion() ? 'auto' : 'smooth',
              block: 'start',
            })
          }
          className="flex min-h-[54px] w-full items-center justify-between px-5 text-[15px] text-[#f6f2e9]"
          style={{ background: SAGE }}
        >
          <span>{t.bookT}</span>
          <svg viewBox="0 0 24 24" className="h-4 w-4 rtl:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M5 12h13M12 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  )
}

function Panel({
  k,
  title,
  body,
  lang,
  align = 'start',
}: {
  k: string
  title: string
  body: string
  lang: Lang
  align?: 'start' | 'end'
}) {
  return (
    <section className="relative flex min-h-[86dvh] flex-col justify-end px-5 pb-[16dvh]">
      <div
        data-slow
        className={align === 'end' ? 'ms-auto max-w-[32ch] text-end' : 'max-w-[32ch]'}
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#2a2c27]/45">{k}</p>
        <h2
          className="mt-3 text-[11vw] leading-[1.02] tracking-[-0.02em] sm:text-[46px]"
          style={{ fontFamily: lang === 'ar' ? undefined : "'Fraunces', serif", fontWeight: 300 }}
        >
          {title}
        </h2>
        <p className="mt-4 text-[15px] leading-[1.68] text-[#2a2c27]/70">{body}</p>
      </div>
    </section>
  )
}

/** No-WebGL still. The same form, held at the top of an exhale. */
/** No-WebGL still: the same object, drawn flat. */
function StillForm() {
  return (
    <svg viewBox="0 0 390 560" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
      <g fill="none" strokeLinecap="round">
        <path d="M148 96 C120 150 118 210 150 250 C176 282 190 300 194 330" stroke="#4c5747" strokeWidth="15" />
        <path d="M242 96 C270 150 272 210 240 250 C214 282 200 300 196 330" stroke="#4c5747" strokeWidth="15" />
        <circle cx="196" cy="332" r="12" fill="#cbc4b4" stroke="none" />
        <path d="M196 344 L196 380" stroke="#cbc4b4" strokeWidth="13" />
        {[148, 242].map((x) => (
          <g key={x}>
            <path d={`M${x} 96 L${x + (x < 200 ? 10 : -10)} 78`} stroke="#cbc4b4" strokeWidth="12" />
            <circle cx={x + (x < 200 ? 14 : -14)} cy="72" r="12" fill="#2c352a" stroke="none" />
          </g>
        ))}
        <ellipse cx="196" cy="432" rx="62" ry="58" fill="#cbc4b4" stroke="none" />
        <ellipse cx="196" cy="432" rx="50" ry="46" fill="#f0ead9" stroke="none" />
      </g>
    </svg>
  )
}
