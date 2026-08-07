import * as THREE from 'three'

/**
 * Brushed-metal roughness map, generated at runtime. Fine vertical streaks with
 * a low-frequency band on top so the highlight breaks up instead of sliding as
 * one clean bar. 256px is plenty at the scale this reads on a phone.
 */
export function brushedRoughness(size = 256, base = 0.3, spread = 0.22) {
  const data = new Uint8Array(size * size * 4)
  const cols = new Float32Array(size)
  for (let x = 0; x < size; x++) cols[x] = Math.random()

  for (let y = 0; y < size; y++) {
    const band = 0.5 + 0.5 * Math.sin((y / size) * Math.PI * 3.0)
    for (let x = 0; x < size; x++) {
      // smear each column vertically by sampling a slowly drifting neighbour
      const drift = Math.sin(y * 0.07 + x * 0.9) * 1.5
      const xi = (x + Math.round(drift) + size) % size
      const streak = cols[xi] * 0.75 + cols[(xi + 1) % size] * 0.25
      const v = base + (streak - 0.5) * spread + (band - 0.5) * 0.05
      const c = Math.max(0, Math.min(255, Math.round(v * 255)))
      const i = (y * size + x) * 4
      data[i] = c
      data[i + 1] = c
      data[i + 2] = c
      data[i + 3] = 255
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 3)
  tex.needsUpdate = true
  return tex
}

/** Matte ceramic: coarse, isotropic speckle. */
export function ceramicRoughness(size = 128, base = 0.66) {
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const v = base + (Math.random() - 0.5) * 0.16
    const c = Math.max(0, Math.min(255, Math.round(v * 255)))
    data[i * 4] = c
    data[i * 4 + 1] = c
    data[i * 4 + 2] = c
    data[i * 4 + 3] = 255
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4, 6)
  tex.needsUpdate = true
  return tex
}
