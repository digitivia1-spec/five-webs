import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { DISHES } from './dishes'
import { perfTier, prefersReducedMotion } from '../../lib/device'

/**
 * The room, not the food. Domain-warped noise standing in for heat, smoke and
 * embers, with every parameter interpolated live from the dish under your thumb,
 * so a half finished swipe leaves the wall half way between two dishes.
 */
const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

// No precision qualifier here on purpose: three prepends the renderer's, which
// is highp and is auto-downgraded only where highp does not exist. This shader
// genuinely needs highp -- a mediump float carries 10 bits of mantissa and every
// hash worth using needs ~16 before fract() means anything, so under mediump the
// noise collapses to a constant and the whole wall renders as its base colour,
// which is near-black. Desktop ANGLE promotes mediump to highp and hides it; a
// phone does not. hasHighpFragment() gates the canvas so the still runs instead.
const FRAG = /* glsl */ `
varying vec2 vUv;
uniform float uTime;
uniform float uAspect;
uniform vec3 uDeep;
uniform vec3 uLit;
uniform float uWarp;
uniform float uGrain;
uniform float uHeat;
uniform int uOct;

// Hash without sine: stays inside a sane range instead of relying on the
// fractional tail of a very large number.
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    if (i >= uOct) break;
    v += a * vnoise(p);
    p = p * 2.03 + vec2(11.3, 7.7);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  vec2 p = vec2((uv.x - 0.5) * uAspect, uv.y - 0.5) * 2.4;

  float t = uTime * 0.055;
  vec2 q = vec2(fbm(p * uWarp + vec2(0.0, t)), fbm(p * uWarp + vec2(5.2, -t * 0.8)));
  vec2 r = vec2(
    fbm(p * uWarp + 3.4 * q + vec2(1.7, 9.2) + t * 0.6),
    fbm(p * uWarp + 3.4 * q + vec2(8.3, 2.8) - t * 0.4)
  );
  float f = fbm(p * uWarp + 3.2 * r);

  // embers rise: bias the field upward so the motion has a direction
  float rise = smoothstep(0.0, 1.0, uv.y * 0.85 + f * 0.5);
  float band = pow(clamp(f * 1.55, 0.0, 1.0), 1.35);

  vec3 col = mix(uDeep, uLit, band * (0.35 + rise * 0.75) * uHeat);
  col = mix(col, uLit, pow(band, 5.0) * 0.5);

  // vignette, then film grain over everything so no area reads as flat digital
  float vig = smoothstep(1.28, 0.24, length(vec2((uv.x - 0.5) * uAspect, uv.y - 0.52)));
  col *= 0.42 + vig * 0.72;

  float g = hash(uv * 1400.0 + fract(uTime) * 91.0) - 0.5;
  col += g * uGrain;

  gl_FragColor = vec4(col, 1.0);
}
`

export default function Material({ deck }: { deck: { i: number; t: number } }) {
  const tier = perfTier()
  const reduced = prefersReducedMotion()
  const { size } = useThree()
  const clock = useRef(reduced ? 12 : 0)

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uDeep: { value: new THREE.Color(...DISHES[0].deep) },
      uLit: { value: new THREE.Color(...DISHES[0].lit) },
      uWarp: { value: DISHES[0].warp },
      uGrain: { value: DISHES[0].grain },
      uHeat: { value: 1 },
      uOct: { value: tier === 'low' ? 2 : tier === 'mid' ? 3 : 4 },
    }),
    [tier],
  )

  const a = useMemo(() => new THREE.Color(), [])
  const b = useMemo(() => new THREE.Color(), [])

  useFrame((_, dt) => {
    if (!reduced) clock.current += Math.min(dt, 0.05)
    uniforms.uTime.value = clock.current
    uniforms.uAspect.value = size.width / size.height

    const i = Math.max(0, Math.min(DISHES.length - 1, deck.i))
    const j = Math.max(0, Math.min(DISHES.length - 1, deck.i + (deck.t >= 0 ? 1 : -1)))
    const k = Math.min(1, Math.abs(deck.t))
    const from = DISHES[i]
    const to = DISHES[j]

    a.setRGB(...from.deep).lerp(b.setRGB(...to.deep), k)
    uniforms.uDeep.value.copy(a)
    a.setRGB(...from.lit).lerp(b.setRGB(...to.lit), k)
    uniforms.uLit.value.copy(a)
    uniforms.uWarp.value += (from.warp + (to.warp - from.warp) * k - uniforms.uWarp.value) * 0.12
    uniforms.uGrain.value += (from.grain + (to.grain - from.grain) * k - uniforms.uGrain.value) * 0.12
  })

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={uniforms}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  )
}
