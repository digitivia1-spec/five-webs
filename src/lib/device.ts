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

/**
 * Does a fragment shader get a real highp float here?
 *
 * WebGL1 makes highp optional in fragment shaders. Any procedural noise worth
 * looking at needs it: mediump carries 10 bits of mantissa and a hash needs
 * about 16 before fract() returns anything but a constant. Without this check a
 * phone renders a flat fill and it looks like the page is broken, which is
 * exactly what it is.
 */
export function hasHighpFragment(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) return false
    const f = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)
    return !!f && f.precision >= 23
  } catch {
    return false
  }
}
