import { useCallback, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { prefersReducedMotion } from '../../lib/device'

const COMMIT = 0.62

/**
 * Buying is one deliberate gesture, not a tap you can fire by accident while
 * scrolling a fixed bar with your thumb. Drag the handle across; let go before
 * the commit point and it springs back. Tapping it also commits, so the gesture
 * is never the only way through.
 */
export default function SlideToAdd({
  price,
  onAdd,
}: {
  price: string
  onAdd: (n: number) => void
}) {
  const [added, setAdded] = useState(false)
  const [qty, setQty] = useState(1)
  const track = useRef<HTMLDivElement>(null)
  const handle = useRef<HTMLButtonElement>(null)
  const fill = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  const reduced = prefersReducedMotion()

  const paint = useCallback((t: number) => {
    const el = track.current
    if (!el || !handle.current || !fill.current || !label.current) return
    const span = el.clientWidth - 52
    handle.current.style.transform = `translateX(${t * span}px)`
    fill.current.style.transform = `scaleX(${0.09 + t * 0.91})`
    label.current.style.opacity = String(Math.max(0, 1 - t * 2.1))
  }, [])

  const commit = useCallback(() => {
    if (added) return
    setAdded(true)
    onAdd(1)
    if (navigator.vibrate) navigator.vibrate(12)
  }, [added, onAdd])

  useEffect(() => {
    const node = handle.current
    const el = track.current
    if (!node || !el || added) return

    let id: number | null = null
    let startX = 0
    let t = 0
    let moved = 0

    const down = (e: PointerEvent) => {
      if (id !== null) return
      id = e.pointerId
      node.setPointerCapture(id)
      startX = e.clientX
      moved = 0
      gsap.killTweensOf({})
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      const span = el.clientWidth - 52
      t = Math.max(0, Math.min(1, (e.clientX - startX) / span))
      moved = Math.max(moved, Math.abs(e.clientX - startX))
      paint(t)
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      try {
        node.releasePointerCapture(id)
      } catch {
        /* already released */
      }
      id = null
      if (t >= COMMIT || moved < 6) {
        // snap the rest of the way, then flip state at the end of the travel
        const o = { v: t }
        gsap.to(o, {
          v: 1,
          duration: reduced ? 0 : 0.28,
          ease: 'mass',
          onUpdate: () => paint(o.v),
          onComplete: commit,
        })
      } else {
        const o = { v: t }
        gsap.to(o, {
          v: 0,
          duration: reduced ? 0 : 0.42,
          ease: 'mass',
          onUpdate: () => paint(o.v),
        })
      }
      t = 0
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
  }, [added, commit, paint, reduced])

  const step = (d: number) => {
    const n = Math.max(1, Math.min(9, qty + d))
    if (n === qty) return
    setQty(n)
    onAdd(d)
    if (navigator.vibrate) navigator.vibrate(8)
  }

  if (added) {
    return (
      <div className="flex items-stretch gap-2" data-bag-state>
        <div className="flex items-center border border-white/15">
          <button
            type="button"
            aria-label="Remove one"
            onClick={() => step(-1)}
            className="h-[52px] w-11 font-mono text-lg text-[#efe9e1]/70 active:bg-white/10"
          >
            &minus;
          </button>
          <span className="w-7 text-center font-display text-lg tabular-nums">{qty}</span>
          <button
            type="button"
            aria-label="Add one"
            onClick={() => step(1)}
            className="h-[52px] w-11 font-mono text-lg text-[#efe9e1]/70 active:bg-white/10"
          >
            +
          </button>
        </div>
        <button
          type="button"
          className="flex min-h-[52px] flex-1 items-center justify-between bg-[#ff4a1c] px-4 font-display text-[15px] uppercase tracking-[0.06em] text-[#0a0908] transition-transform duration-100 active:scale-[0.985]"
        >
          <span>Checkout</span>
          <span className="tabular-nums">{money(price, qty)}</span>
        </button>
      </div>
    )
  }

  return (
    <div
      ref={track}
      className="relative h-[52px] w-full select-none overflow-hidden border border-white/15 bg-white/[0.03]"
    >
      <div
        ref={fill}
        aria-hidden
        className="absolute inset-y-0 left-0 w-full origin-left bg-[#ff4a1c]"
        style={{ transform: 'scaleX(0.09)' }}
      />
      <span
        ref={label}
        className="pointer-events-none absolute inset-0 grid place-items-center font-mono text-[11px] uppercase tracking-[0.28em] text-white/70"
      >
        Slide to add — {price}
      </span>
      <button
        ref={handle}
        type="button"
        aria-label={`Add to bag, ${price}`}
        onClick={commit}
        className="absolute inset-y-0 left-0 grid w-[52px] place-items-center bg-[#ff4a1c] text-[#0a0908]"
        style={{ touchAction: 'none' }}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </div>
  )
}

function money(price: string, qty: number) {
  const n = Number(price.replace(/[^0-9.]/g, '')) * qty
  return price.replace(/[\d,.]+/, n.toLocaleString('en-GB'))
}
