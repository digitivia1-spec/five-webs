import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Material from './Material'
import Food from './Food'
import Plate, { useFoodPhotos } from './Plate'
import { PhotoCredits } from '../../ui/Photo'
import { DISHES, RCOPY } from './dishes'
import { useSmoothScroll, useScrollTriggerCleanup } from '../../lib/smooth'
import {
  canRender3D,
  dprCap,
  hasHighpFragment,
  perfTier,
  prefersReducedMotion,
} from '../../lib/device'
import { Cursor, Faq, Footer, Header, Marquee, Reviews, Stats } from '../../ui/Chrome'
import type { Theme } from '../../ui/theme'

gsap.registerPlugin(ScrollTrigger)

type Lang = 'en' | 'ar'

const theme = (lang: Lang): Theme => ({
  bg: '#140b06',
  panel: '#1d1109',
  ink: '#f2e4ce',
  dim: 'rgba(242,228,206,0.7)',
  line: 'rgba(242,228,206,0.16)',
  accent: '#e8a25c',
  accentInk: '#140b06',
  display: lang === 'ar' ? "'Reem Kufi', sans-serif" : "'Bodoni Moda', serif",
  body: "'IBM Plex Sans Arabic', sans-serif",
  mono: lang === 'ar' ? "'IBM Plex Sans Arabic', sans-serif" : "'JetBrains Mono', monospace",
  caps: false,
  dir: lang === 'ar' ? 'rtl' : 'ltr',
})

const RNAV = {
  en: [
    { label: 'The list', href: '#', meta: '06' },
    { label: 'Book a table', href: '#', meta: '40 seats' },
    { label: 'The oven', href: '#' },
    { label: 'Find us', href: '#', meta: 'Al Mankhool' },
    { label: 'Private hire', href: '#' },
    { label: 'Work here', href: '#' },
  ],
  ar: [
    { label: 'القائمة', href: '#', meta: '٠٦' },
    { label: 'احجز طاولة', href: '#', meta: '٤٠ مقعدًا' },
    { label: 'التنّور', href: '#' },
    { label: 'موقعنا', href: '#', meta: 'المنخول' },
    { label: 'حجز خاص', href: '#' },
    { label: 'اعمل معنا', href: '#' },
  ],
}

export default function Restaurant() {
  const [lang, setLang] = useState<Lang>('en')
  const [i, setI] = useState(0)
  const [loop, setLoop] = useState<'always' | 'never'>('always')
  const deck = useMemo(() => ({ i: 0, t: 0 }), [])
  const progress = useMemo(() => ({ p: 0 }), [])
  // real photography if it has been supplied, the procedural plate if not
  const photos = useFoodPhotos()
  const reduced = prefersReducedMotion()
  // this site is nothing but a shader, so float precision is a hard requirement
  const use3D = canRender3D() && hasHighpFragment() && perfTier() !== 'low'
  const t = RCOPY[lang]
  const tk = useMemo(() => theme(lang), [lang])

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

    // Position is always index + offset, and the index is the React state. On
    // release we commit the index first and rewrite the offset so the pixels do
    // not move, then relax the offset to zero. Nothing can end up a dish apart.
    const paint = () => {
      track.style.transform = `translateX(${-(deck.i + deck.t * rtl) * 100 * rtl}%)`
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
      deck.t = Math.max(-1, Math.min(1, frac))
      paint()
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
      const moved = next - deck.i

      // commit the index, then shift the offset by the same amount in the other
      // direction so the frame is pixel identical, then let the offset relax
      deck.i = next
      deck.t -= moved
      setI(next)
      paint()

      const o = { v: deck.t }
      gsap.to(o, {
        v: 0,
        duration: reduced ? 0 : 0.72,
        ease: 'simmer',
        onUpdate: () => {
          deck.t = o.v
          paint()
        },
        onComplete: () => {
          deck.t = 0
          paint()
        },
      })
      if (navigator.vibrate && commit) navigator.vibrate(8)
    }

    node.addEventListener('pointerdown', down)
    node.addEventListener('pointermove', move)
    node.addEventListener('pointerup', up)
    node.addEventListener('pointercancel', up)
    paint()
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
      ScrollTrigger.create({
        trigger: root.current!,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          progress.p = self.progress
        },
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
          <Suspense fallback={<StillWall deep={hex(d.deep)} lit={hex(d.lit)} />}>
            <Canvas
              frameloop={loop}
              dpr={dprCap()}
              shadows
              gl={{ antialias: true }}
              camera={{ fov: 34, position: [0, 5.4, 7.9], near: 0.1, far: 60 }}
            >
              {/* the shader wall is the backdrop of the photograph now, not the
                  photograph. It draws first, ignores depth, and the plate is lit
                  in front of it. */}
              <group renderOrder={-1}>
                <Material deck={deck} />
              </group>
              {!photos && <Food deck={deck} progress={progress} />}
            </Canvas>
          </Suspense>
        ) : (
          <StillWall deep={hex(d.deep)} lit={hex(d.lit)} />
        )}
      </div>

      {photos && (
        <div className="pointer-events-none fixed inset-0 z-[5]">
          <Plate index={i} deck={deck} progress={progress} />
        </div>
      )}

      <div
        className="pointer-events-none fixed inset-0 z-[15]"
        style={{
          background:
            'linear-gradient(180deg, rgba(12,7,4,0.72) 0%, rgba(12,7,4,0) 22%, rgba(12,7,4,0) 40%, rgba(12,7,4,0.78) 100%)',
        }}
      />

      <Cursor t={tk} />

      <Header
        t={tk}
        ease="simmer"
        brand={
          <span
            className="text-[19px]"
            style={{ fontFamily: lang === 'ar' ? "'Reem Kufi', sans-serif" : "'Bodoni Moda', serif" }}
          >
            {t.brand}
          </span>
        }
        nav={RNAV[lang]}
        right={
          <div className="flex items-center">
            {(['en', 'ar'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                aria-pressed={lang === l}
                className={`min-h-[44px] min-w-[40px] font-mono text-[11px] uppercase ${
                  lang === l ? 'text-[#f2e4ce]' : 'text-[#f2e4ce]/35'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        }
      />

      <div className="relative z-30">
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
                      cards.current.style.transform = `translateX(${-(k + deck.t * rtl) * 100 * rtl}%)`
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

        <div className="relative z-40" style={{ background: '#140b06' }}>
          <Marquee
            t={tk}
            items={
              lang === 'ar'
                ? ['فرن حطب واحد', 'أربعون مقعدًا', 'بلا لافتة', 'يوميًا من ٦ مساءً', 'الخبز يُخبز عند الطلب']
                : ['One wood oven', 'Forty seats', 'No sign on the door', 'Seven days from 18:00', 'Bread baked to order']
            }
            speed={36}
          />
        </div>

        <Stats
          t={tk}
          title={lang === 'ar' ? 'الغرفة بالأرقام' : 'The room in numbers'}
          items={
            lang === 'ar'
              ? ([
                  ['٤٨٠', '°م', 'حرارة جدار التنور. الخبز يحتاج دقيقة وأربعين ثانية.'],
                  ['٩', 'ساعات', 'كتف الخروف في قاع الفرن بعد أن تهدأ النار.'],
                  ['٤٠', 'مقعدًا', 'غرفة واحدة. لا طابق علوي ولا قسم خاص.'],
                  ['٦', 'أطباق', 'القائمة كلها. تتغير حين يتغير السوق.'],
                ] as [string, string, string][])
              : ([
                  ['480', '°C', 'Oven wall. Bread takes one minute forty and then it is done.'],
                  ['9', 'hrs', 'Lamb shoulder at the back, after the fire has gone quiet.'],
                  ['40', 'seats', 'One room. No upstairs, no private section, no second sitting rush.'],
                  ['6', 'dishes', 'The whole list. It changes when the market changes.'],
                ] as [string, string, string][])
          }
        />

        <Reviews
          t={tk}
          title={lang === 'ar' ? 'ما كُتب عنّا' : 'What people wrote'}
          score={lang === 'ar' ? '٤٫٨' : '4.8'}
          count={lang === 'ar' ? '١٬٤٠٢ تقييم' : '1,402 reviews'}
          items={
            lang === 'ar'
              ? [
                  { who: 'ن. الحمادي', where: 'زيارة رابعة', stars: 5, body: 'الباذنجان وحده يستحق الطريق. ولا توجد صورة له في أي مكان، وهذا مقصود على ما يبدو.' },
                  { who: 'ج. أوكافور', where: 'زيارة أولى', stars: 5, body: 'لم أجد اللافتة. سألت في المصعد فقال رجل: الطابق الأول، ستشمّه.' },
                  { who: 'م. رضا', where: 'منتظم', stars: 5, body: 'ست أطباق فقط. لم أشتق يومًا لطبق سابع.' },
                  { who: 'س. تانكو', where: 'زيارة ثانية', stars: 4, body: 'انتظرنا خمسًا وثلاثين دقيقة على الطاولة. كان الخروف يستحق، لكن قولوها للناس.' },
                ]
              : [
                  { who: 'N. Al Hammadi', where: 'Fourth visit', stars: 5, body: 'The aubergine alone is worth the drive. There is no photograph of it anywhere, apparently on purpose.' },
                  { who: 'J. Okafor', where: 'First visit', stars: 5, body: 'I could not find the sign. A man in the lift said first floor, you will smell it. He was right.' },
                  { who: 'M. Reza', where: 'Regular', stars: 5, body: 'Six dishes. I have never once wanted a seventh.' },
                  { who: 'S. Tanko', where: 'Second visit', stars: 4, body: 'Thirty five minutes for a table. Worth it for the lamb, but tell people.' },
                ]
          }
        />

        <Faq
          t={tk}
          title={lang === 'ar' ? 'قبل أن تأتي' : 'Before you come'}
          items={
            lang === 'ar'
              ? ([
                  ['هل تقبلون الحجز؟', 'نعم، لعشرين مقعدًا من الأربعين. العشرون الأخرى تبقى لمن يأتي ويقف.'],
                  ['أين اللافتة؟', 'لا توجد. الطابق الأول، الباب على اليمين بعد المصعد، والرائحة تدلّك.'],
                  ['هل لديكم أطباق نباتية؟', 'أربعة من الستة نباتية أصلًا، لا كنسخة بديلة.'],
                  ['هل يمكن اصطحاب الأطفال؟', 'نعم. الغرفة صاخبة أصلًا، فلن يزعج أحد أحدًا.'],
                  ['ماذا لو نفد الخروف؟', 'نغلق. هذا يحدث نحو مرتين في الأسبوع، وغالبًا قبل العاشرة.'],
                ] as [string, string][])
              : ([
                  ['Do you take bookings?', 'For twenty of the forty seats. The other twenty stay for whoever walks in and waits.'],
                  ['Where is the sign?', 'There is not one. First floor, door on the right past the lift, follow the smell.'],
                  ['Anything for vegetarians?', 'Four of the six dishes are vegetarian to begin with, not as a substitution.'],
                  ['Can I bring children?', 'Yes. The room is already loud, so nobody will notice.'],
                  ['What if the lamb runs out?', 'We close. It happens about twice a week, usually before ten.'],
                  ['Is there parking?', 'On the street after seven, free. The building car park is not ours and they will tow.'],
                ] as [string, string][])
          }
        />
      </div>

      <Footer
        t={tk}
        wordmark={t.brand}
        blurb={
          lang === 'ar'
            ? 'فرن واحد وغرفة واحدة في المنخول. لا لافتة، ولا صور للطعام، وست أطباق.'
            : 'One oven and one room in Al Mankhool. No sign, no photographs of the food, six dishes.'
        }
        cols={
          lang === 'ar'
            ? [
                { title: 'القائمة', items: ['الأطباق الستة', 'المشروبات', 'الحلو', 'قائمة اليوم'] },
                { title: 'الزيارة', items: ['احجز طاولة', 'المواعيد', 'الموقع', 'حجز خاص'] },
                { title: 'عنّا', items: ['التنّور', 'المزارعون', 'الطاقم', 'اعمل معنا'] },
                { title: 'أخرى', items: ['بطاقة هدية', 'الصحافة', 'تواصل'] },
              ]
            : [
                { title: 'The list', items: ['Six dishes', 'Drinks', 'Sweet', 'Today’s board'] },
                { title: 'Visit', items: ['Book a table', 'Hours', 'Find us', 'Private hire'] },
                { title: 'About', items: ['The oven', 'Our growers', 'The team', 'Work here'] },
                { title: 'More', items: ['Gift card', 'Press', 'Contact'] },
              ]
        }
        socials={lang === 'ar' ? ['إنستغرام', 'واتساب', 'خرائط جوجل'] : ['Instagram', 'WhatsApp', 'Google Maps']}
        legal={
          lang === 'ar'
            ? ['© ٢٠٢٦ تنّور', 'رخصة ٩٩٤١', 'الخصوصية', 'الحساسية الغذائية']
            : ['© 2026 Tanoor', 'Licence 9941', 'Privacy', 'Allergens']
        }
        newsletterLabel={lang === 'ar' ? 'رسالة حين تتغير القائمة' : 'One note when the list changes'}
        newsletterCta={lang === 'ar' ? 'اشترك' : 'Join'}
        extra={<PhotoCredits t={tk} prefix="food/" />}
      />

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

/**
 * The still. Some phones will only ever see this, so it is the same room drawn
 * with filters instead of a placeholder: three blurred pools of heat in the
 * dish's own colours, a vignette, and the same grain the shader lays over
 * everything. It still changes with the dish you are on.
 */
function StillWall({ deep, lit }: { deep: string; lit: string }) {
  return (
    <svg viewBox="0 0 390 844" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="rw-a" cx="42%" cy="32%" r="62%">
          <stop offset="0" stopColor={lit} stopOpacity="0.95" />
          <stop offset="1" stopColor={lit} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rw-b" cx="76%" cy="56%" r="46%">
          <stop offset="0" stopColor={lit} stopOpacity="0.62" />
          <stop offset="1" stopColor={lit} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rw-c" cx="20%" cy="74%" r="52%">
          <stop offset="0" stopColor={lit} stopOpacity="0.44" />
          <stop offset="1" stopColor={lit} stopOpacity="0" />
        </radialGradient>
        <filter id="rw-soft" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="38" />
        </filter>
        <filter id="rw-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <radialGradient id="rw-vig" cx="50%" cy="50%" r="72%">
          <stop offset="0.42" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.66" />
        </radialGradient>
      </defs>
      <rect width="390" height="844" fill={deep} />
      <g filter="url(#rw-soft)">
        <rect width="390" height="844" fill="url(#rw-a)" />
        <rect width="390" height="844" fill="url(#rw-b)" />
        <rect width="390" height="844" fill="url(#rw-c)" />
      </g>
      <rect width="390" height="844" fill="url(#rw-vig)" />
      <rect
        width="390"
        height="844"
        filter="url(#rw-grain)"
        opacity="0.12"
        style={{ mixBlendMode: 'overlay' }}
      />
    </svg>
  )
}

const hex = (c: [number, number, number]) =>
  '#' +
  c
    .map((v) =>
      Math.round(Math.max(0, Math.min(1, v)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
