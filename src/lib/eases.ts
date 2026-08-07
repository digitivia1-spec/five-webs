import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'

gsap.registerPlugin(CustomEase)

let registered = false

/**
 * One authored ease per site. Each curve is drawn for its subject, not picked
 * off a menu, and every timeline on that site uses only its own curve.
 */
export function registerEases() {
  if (registered) return
  registered = true

  // MASS - commerce. Slow to leave, then heavy arrival with no overshoot.
  // Reads as inertia in a dense object.
  CustomEase.create('mass', 'M0,0 C0.16,0 0.2,0.32 0.36,0.66 0.52,1 0.72,1 1,1')

  // BREATH - clinic. Symmetric, unhurried, no acceleration spike anywhere.
  CustomEase.create('breath', 'M0,0 C0.32,0 0.34,0.14 0.5,0.5 0.66,0.86 0.68,1 1,1')

  // PLUMB - real estate. Linear settle, one crisp deceleration. Architectural.
  CustomEase.create('plumb', 'M0,0 C0.06,0.6 0.12,0.86 0.28,0.94 0.5,1.02 0.7,1 1,1')

  // SIMMER - restaurant. Long lazy lead-in, then a soft swell.
  CustomEase.create('simmer', 'M0,0 C0.44,0 0.2,0.5 0.5,0.76 0.72,0.95 0.86,1 1,1')

  // TORQUE - automotive. Sharp launch, held speed, clean stop.
  CustomEase.create('torque', 'M0,0 C0.05,0.42 0.14,0.78 0.34,0.9 0.6,1.02 0.78,1 1,1')
}
