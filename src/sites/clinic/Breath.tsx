import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { perfTier, prefersReducedMotion } from '../../lib/device'

/**
 * One form, breathing at eleven cycles a minute: a resting adult rate. The
 * inhale is short and the exhale is long, which is what makes it read as calm
 * rather than as a looping animation.
 */
const VERT = /* glsl */ `
uniform float uTime;
uniform float uBreath;
uniform float uAmp;
varying vec3 vNormalW;
varying vec3 vViewW;
varying float vLift;

float field(vec3 p, float t) {
  float a = sin(p.x * 2.6 + t * 0.55) * sin(p.y * 2.1 - t * 0.4) * sin(p.z * 2.4 + t * 0.31);
  float b = sin(p.y * 4.3 + t * 0.22) * 0.34;
  float c = sin(p.x * 1.3 - p.z * 1.7 + t * 0.17) * 0.5;
  return a * 0.6 + b + c * 0.4;
}

vec3 displaced(vec3 p, float t) {
  return p * (1.0 + uAmp * field(p, t) + uBreath * 0.085);
}

void main() {
  float t = uTime;
  vec3 p = normalize(position);
  vec3 d = displaced(p, t);

  // rebuild the normal from two neighbours, otherwise the shading stays
  // spherical while the surface is not
  vec3 tangent = normalize(cross(p, vec3(0.0, 1.0, 0.0) + vec3(0.001)));
  vec3 bitan = normalize(cross(p, tangent));
  float e = 0.045;
  vec3 d1 = displaced(normalize(p + tangent * e), t);
  vec3 d2 = displaced(normalize(p + bitan * e), t);
  vec3 n = normalize(cross(d1 - d, d2 - d));
  if (dot(n, p) < 0.0) n = -n;

  vLift = field(p, t);
  vec4 world = modelMatrix * vec4(d, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * n);
  vViewW = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const FRAG = /* glsl */ `
precision mediump float;
uniform vec3 uDeep;
uniform vec3 uLit;
uniform vec3 uRim;
varying vec3 vNormalW;
varying vec3 vViewW;
varying float vLift;

void main() {
  vec3 n = normalize(vNormalW);
  vec3 key = normalize(vec3(-0.45, 0.8, 0.6));
  float lambert = clamp(dot(n, key) * 0.5 + 0.5, 0.0, 1.0);
  float wrap = pow(lambert, 1.45);

  float fres = pow(1.0 - clamp(dot(n, normalize(vViewW)), 0.0, 1.0), 2.3);

  vec3 col = mix(uDeep, uLit, wrap);
  col = mix(col, uRim, fres * 0.55);
  col += vLift * 0.028;

  gl_FragColor = vec4(col, 1.0);
}
`

export default function Breath({
  progress,
  onPhase,
}: {
  progress: { p: number }
  onPhase?: (v: number) => void
}) {
  const tier = perfTier()
  const reduced = prefersReducedMotion()
  const mesh = useRef<THREE.Mesh>(null)
  const clock = useRef(reduced ? 2.2 : 0)

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uBreath: { value: 0 },
      uAmp: { value: 0.13 },
      uDeep: { value: new THREE.Color('#5d6f58') },
      uLit: { value: new THREE.Color('#b9c4ab') },
      uRim: { value: new THREE.Color('#f0ead9') },
    }),
    [],
  )

  const detail = tier === 'low' ? 24 : tier === 'mid' ? 48 : 72

  useFrame((_, dt) => {
    if (!reduced) clock.current += Math.min(dt, 0.05)
    const t = clock.current
    uniforms.uTime.value = t

    // 11 breaths a minute: 5.45s. Short in, long out, small pause.
    const cyc = (t % 5.45) / 5.45
    const b = cyc < 0.38 ? ease(cyc / 0.38) : 1 - ease((cyc - 0.38) / 0.62)
    uniforms.uBreath.value = reduced ? 0.5 : b
    onPhase?.(reduced ? 0.5 : b)

    if (mesh.current) {
      const p = progress.p
      mesh.current.rotation.y = -0.35 + p * 0.9 + (reduced ? 0 : t * 0.026)
      mesh.current.rotation.x = 0.12 - p * 0.24
      mesh.current.position.y = 0.35 - p * 0.5
      const s = 1 + (reduced ? 0.02 : b * 0.035) - p * 0.12
      mesh.current.scale.setScalar(s)
    }
  })

  return (
    <mesh ref={mesh}>
      <icosahedronGeometry args={[1.28, detail]} />
      <shaderMaterial vertexShader={VERT} fragmentShader={FRAG} uniforms={uniforms} />
    </mesh>
  )
}

function ease(x: number) {
  const c = Math.max(0, Math.min(1, x))
  return c * c * (3 - 2 * c)
}
