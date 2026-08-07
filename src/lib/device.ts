/** Runtime capability probe. Read once, cheap, no listeners. */

export const isTouch = () =>
  typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Rough tier. Mid-range Android reports 4-8 cores but weak GPU, so we lean on
 *  deviceMemory + coarse pointer rather than trusting core count alone. */
export function perfTier(): 'low' | 'mid' | 'high' {
  if (typeof navigator === 'undefined') return 'high'
  const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 4
  const cores = navigator.hardwareConcurrency ?? 4
  const coarse = isTouch()
  if (mem <= 2 || cores <= 4) return 'low'
  if (coarse && (mem <= 4 || cores <= 6)) return 'mid'
  return coarse ? 'mid' : 'high'
}

export const dprCap = (): [number, number] =>
  isTouch() ? [1, 1.5] : [1, 2]

/** WebGL availability. Low tier or no context => shader-free poster fallback. */
export function canRender3D(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
