import { useCallback, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { prefersReducedMotion } from '../../lib/device'
import { COPY, SLOTS, localiseNum, type Lang } from './copy'

const ROW = 56
const HOLD_MS = 1150

/**
 * The whole booking lives in the bottom third and needs one thumb: chips you
 * flick, a wheel you roll, and a hold to commit. Nothing here is a hover
 * target and nothing commits on a single tap, because a tap is what happens
 * when a phone slips.
 */
export default function Booking({ lang }: { lang: Lang }) {
  const t = COPY[lang]
  const [day, setDay] = useState(2)
  const [slot, setSlot] = useState(5)
  const [booked, setBooked] = useState(false)
  const wheel = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const ring = useRef<SVGCircleElement>(null)
  const holdTl = useRef<gsap.core.Tween | null>(null)
  const [holding, setHolding] = useState(false)
  const reduced = prefersReducedMotion()

  const paint = useCallback((y: number) => {
    if (!list.current) return
    list.current.style.transform = `translateY(${y}px)`
    const centre = -y / ROW
    for (const el of Array.from(list.current.children) as HTMLElement[]) {
      const i = Number(el.dataset.i)
      const d = Math.abs(i - centre)
      el.style.opacity = String(Math.max(0.12, 1 - d * 0.42))
      el.style.transform = `scale(${Math.max(0.72, 1 - d * 0.13)})`
    }
  }, [])

  useEffect(() => {
    paint(-slot * ROW)
  }, [paint, slot])

  useEffect(() => {
    const node = wheel.current
    if (!node || booked) return
    let id: number | null = null
    let startY = 0
    let base = 0
    let y = 0
    let vel = 0
    let lastT = 0

    const down = (e: PointerEvent) => {
      if (id !== null) return
      id = e.pointerId
      node.setPointerCapture(id)
      gsap.killTweensOf({})
      startY = e.clientY
      base = -slot * ROW
      y = base
      vel = 0
      lastT = e.timeStamp
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      const prev = y
      y = base + (e.clientY - startY)
      const dt = Math.max(8, e.timeStamp - lastT)
      lastT = e.timeStamp
      vel = ((y - prev) / dt) * 16
      // rubber band past the ends instead of a hard stop
      const min = -(SLOTS.length - 1) * ROW
      if (y > 0) y = y * 0.35
      if (y < min) y = min + (y - min) * 0.35
      paint(y)
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      try {
        node.releasePointerCapture(id)
      } catch {
        /* gone */
      }
      id = null
      const projected = y + vel * 9
      const next = Math.max(
        0,
        Math.min(SLOTS.length - 1, Math.round(-projected / ROW)),
      )
      const o = { v: y }
      gsap.to(o, {
        v: -next * ROW,
        duration: reduced ? 0 : 0.95,
        ease: 'breath',
        onUpdate: () => paint(o.v),
        onComplete: () => setSlot(next),
      })
      if (navigator.vibrate) navigator.vibrate(6)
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
  }, [booked, paint, reduced, slot])

  const startHold = () => {
    if (booked || !ring.current) return
    setHolding(true)
    const o = { v: 0 }
    holdTl.current = gsap.to(o, {
      v: 1,
      duration: reduced ? 0.15 : HOLD_MS / 1000,
      ease: 'none',
      onUpdate: () => {
        if (ring.current) ring.current.style.strokeDashoffset = String(163 * (1 - o.v))
      },
      onComplete: () => {
        setBooked(true)
        setHolding(false)
        if (navigator.vibrate) navigator.vibrate([10, 40, 18])
      },
    })
  }
  const endHold = () => {
    setHolding(false)
    holdTl.current?.kill()
    if (booked || !ring.current) return
    const cur = 1 - Number(ring.current.style.strokeDashoffset || 163) / 163
    const o = { v: cur }
    gsap.to(o, {
      v: 0,
      duration: 0.5,
      ease: 'breath',
      onUpdate: () => {
        if (ring.current) ring.current.style.strokeDashoffset = String(163 * (1 - o.v))
      },
    })
  }

  if (booked) {
    return (
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#7c8b76]">
          {t.done}
        </p>
        <p className="mt-3 font-display text-[8vw] leading-[1.05] text-[#2a2c27] sm:text-[34px]">
          {localiseNum(SLOTS[slot], lang)} · {t.days[day]}
        </p>
        <p className="mt-1 text-[15px] text-[#2a2c27]/70">
          {t.with} {t.doctor}
        </p>
        <p className="mt-4 max-w-[36ch] text-[14px] leading-[1.6] text-[#2a2c27]/60">
          {t.doneNote}
        </p>
        <button
          type="button"
          onClick={() => setBooked(false)}
          className="mt-5 min-h-[44px] border-b border-[#7c8b76] pb-1 font-mono text-[11px] uppercase tracking-[0.22em] text-[#5d6f58]"
        >
          {t.again}
        </button>
      </div>
    )
  }

  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#2a2c27]/45">
        {t.day}
      </p>
      <div
        className="no-bar -mx-5 mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 pb-1"
        style={{ scrollbarWidth: 'none' }}
      >
        {t.days.map((d, i) => (
          <button
            key={d}
            type="button"
            onClick={() => setDay(i)}
            className={`min-h-[48px] shrink-0 snap-start whitespace-nowrap border px-4 text-[14px] transition-colors duration-500 ${
              i === day
                ? 'border-[#5d6f58] bg-[#5d6f58] text-[#f6f2e9]'
                : 'border-[#2a2c27]/15 text-[#2a2c27]/70'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.26em] text-[#2a2c27]/45">
        {t.time}
      </p>
      <div className="mt-1 flex items-center gap-4">
        <div
          ref={wheel}
          className="relative h-[168px] flex-1 overflow-hidden"
          style={{ touchAction: 'pan-y', maskImage: 'linear-gradient(180deg, transparent, #000 26%, #000 74%, transparent)', WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 26%, #000 74%, transparent)' }}
        >
          <div className="pointer-events-none absolute inset-x-0 top-[56px] h-[56px] border-y border-[#2a2c27]/12" />
          <div ref={list} className="will-change-transform" style={{ paddingTop: 56 }}>
            {SLOTS.map((s, i) => (
              <div
                key={s}
                data-i={i}
                className="flex h-[56px] items-center font-display text-[30px] leading-none text-[#2a2c27]"
              >
                {localiseNum(s, lang)}
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          aria-label={t.hold}
          onPointerDown={startHold}
          onPointerUp={endHold}
          onPointerCancel={endHold}
          onPointerLeave={endHold}
          className="relative grid h-[112px] w-[112px] shrink-0 place-items-center rounded-full bg-[#5d6f58] text-[#f6f2e9]"
          style={{ touchAction: 'none' }}
        >
          <svg viewBox="0 0 60 60" className="absolute inset-0 h-full w-full -rotate-90">
            <circle cx="30" cy="30" r="26" fill="none" stroke="rgba(246,242,233,0.22)" strokeWidth="3" />
            <circle
              ref={ring}
              cx="30"
              cy="30"
              r="26"
              fill="none"
              stroke="#f6f2e9"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="163"
              style={{ strokeDashoffset: 163 }}
            />
          </svg>
          <span className="px-4 text-center font-mono text-[10px] uppercase leading-[1.35] tracking-[0.16em]">
            {holding ? t.holding : t.hold}
          </span>
        </button>
      </div>
    </div>
  )
}
