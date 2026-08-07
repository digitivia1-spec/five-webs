import { useEffect, useRef } from 'react'

const QUARTER = Math.PI / 2

export type Spin = {
  angle: number
  vel: number
  dragging: boolean
  /** last committed face index, 0-3, kept in sync by the physics step */
  face: number
  /** 0-1, how settled the object is. Drives HUD confidence. */
  calm: number
}

export function createSpin(): Spin {
  return { angle: 0, vel: 0, dragging: false, face: 0, calm: 1 }
}

/**
 * One physics step. Free spin decays; once slow enough a critically damped
 * pull takes over and lands the nearest quarter turn. Two regimes, not one
 * spring, because a spring alone either fights the fling or never settles.
 */
const FIXED = 1 / 60

/**
 * Fixed-step integration. A phone that drops to 30fps must not feel like the
 * object got heavier, and clamping a variable dt does exactly that.
 */
export function stepSpin(s: Spin, dt: number) {
  let left = Math.min(dt, 0.25)
  while (left > 0) {
    const d = Math.min(FIXED, left)
    integrate(s, d)
    left -= d
  }
}

function integrate(s: Spin, d: number) {
  if (s.dragging) {
    s.calm = 0
    s.face = faceOf(s.angle)
    return
  }

  const speed = Math.abs(s.vel)
  if (speed > 1.3) {
    s.vel *= Math.pow(0.06, d) // heavy: ~94% shed per second
    s.angle += s.vel * d
  } else {
    const target = Math.round(s.angle / QUARTER) * QUARTER
    const diff = target - s.angle
    // critically damped: stiff enough to feel machined, no overshoot
    const k = 42
    const c = 2 * Math.sqrt(k)
    s.vel += (diff * k - s.vel * c) * d
    s.angle += s.vel * d
    if (Math.abs(diff) < 0.0012 && Math.abs(s.vel) < 0.02) {
      s.angle = target
      s.vel = 0
    }
  }
  s.face = faceOf(s.angle)
  s.calm = Math.max(0, Math.min(1, 1 - Math.abs(s.vel) / 1.4))
}

export function faceOf(angle: number) {
  return ((Math.round(angle / QUARTER) % 4) + 4) % 4
}

/** Pointer plumbing. Lives on a DOM node so it works over the whole hit area,
 *  not only where the mesh happens to be. */
export function useSpinDrag(spin: Spin, onFirstDrag?: () => void) {
  const el = useRef<HTMLDivElement>(null)
  const fired = useRef(false)

  useEffect(() => {
    const node = el.current
    if (!node) return

    let id: number | null = null
    let lastX = 0
    let lastT = 0
    let moved = 0

    const down = (e: PointerEvent) => {
      if (id !== null) return
      id = e.pointerId
      node.setPointerCapture(id)
      spin.dragging = true
      spin.vel = 0
      lastX = e.clientX
      lastT = e.timeStamp
      moved = 0
    }

    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      const dx = e.clientX - lastX
      const dt = Math.max(8, e.timeStamp - lastT) / 1000
      lastX = e.clientX
      lastT = e.timeStamp
      moved += Math.abs(dx)
      // width-relative so a swipe across any phone travels the same arc
      const k = (Math.PI * 2) / Math.max(240, node.clientWidth * 0.95)
      const da = dx * k
      spin.angle += da
      spin.vel = spin.vel * 0.55 + (da / dt) * 0.45
      if (!fired.current && moved > 18) {
        fired.current = true
        onFirstDrag?.()
      }
    }

    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      try {
        node.releasePointerCapture(id)
      } catch {
        /* pointer already gone */
      }
      id = null
      spin.dragging = false
      // a slow drag that ends should not coast
      if (Math.abs(spin.vel) < 0.35) spin.vel = 0
      spin.vel = Math.max(-9, Math.min(9, spin.vel))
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
  }, [spin, onFirstDrag])

  return el
}

/** Keyboard + button equivalent: nudge exactly one face. */
export function nudge(spin: Spin, dir: 1 | -1) {
  const target = Math.round(spin.angle / QUARTER) * QUARTER + dir * QUARTER
  spin.vel = (target - spin.angle) * 6
}
