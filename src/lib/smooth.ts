import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { isTouch, prefersReducedMotion } from './device'

/**
 * Lenis, but only where it earns its keep.
 *
 * On touch devices Lenis hijacks the OS momentum curve and the result fights
 * native scroll on mid-range Android (rubber-band at the ends, dropped flings).
 * So: desktop gets smooth interpolation, touch keeps the platform scroller and
 * only ScrollTrigger's own rAF sync. Reduced-motion gets neither.
 */
export function useSmoothScroll() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger)
    if (prefersReducedMotion()) return

    if (isTouch()) {
      // Native scroll. ScrollTrigger listens to the real scroll event.
      ScrollTrigger.refresh()
      return
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => 1 - Math.pow(1 - t, 4),
      wheelMultiplier: 0.9,
    })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
    }
  }, [])
}

/** Kill every trigger owned by a route on unmount. */
export function useScrollTriggerCleanup() {
  useEffect(
    () => () => {
      ScrollTrigger.getAll().forEach((t) => t.kill())
    },
    [],
  )
}
