import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { perfTier, prefersReducedMotion } from '../../lib/device'

/* ------------------------------------------------------------- noise */

/** Deterministic value noise, baked into geometry at build time. Same shape on
 *  every device and every reload, and nothing to evaluate per frame. */
function mkNoise(seed: number) {
  const g = new Float32Array(256)
  let s = seed
  for (let i = 0; i < 256; i++) {
    s = (s * 1664525 + 1013904223) % 4294967296
    g[i] = s / 4294967296
  }
  const at = (x: number, y: number) => g[(((x | 0) * 57 + (y | 0) * 131) & 255 | 0)]
  const smooth = (t: number) => t * t * (3 - 2 * t)
  return (x: number, y: number) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const xf = smooth(x - xi)
    const yf = smooth(y - yi)
    const a = at(xi, yi)
    const b = at(xi + 1, yi)
    const c = at(xi, yi + 1)
    const d = at(xi + 1, yi + 1)
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf
  }
}

/**
 * Summed octaves of value noise cluster hard around 0.5, so a naive threshold
 * for "this bit is charred" almost never fires. Contrast-stretch the result
 * back out to 0..1 or the bread comes out uniformly pale.
 */
const fbm = (n: (x: number, y: number) => number, x: number, y: number, oct = 3) => {
  let v = 0
  let a = 0.5
  let f = 1
  let norm = 0
  for (let i = 0; i < oct; i++) {
    v += a * n(x * f, y * f)
    norm += a
    f *= 2.07
    a *= 0.5
  }
  v /= norm
  return Math.max(0, Math.min(1, (v - 0.32) / 0.36))
}

const lerpC = (a: string, b: string, t: number) =>
  new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)))

/* --------------------------------------------------------- flatbread */

/**
 * Bread is the one food a mesh can be honest about: an irregular outline, a
 * blistered top, and char that lands exactly where the blisters are. The
 * blister field drives both the displacement and the vertex colour, so the dark
 * patches sit on the high points the way scorching actually works.
 */
function flatbread(detail: number) {
  // A squashed sphere, not a cylinder. A cylinder's end caps are a single
  // triangle fan with no radial rings, so displacing one gives you a cone; a
  // sphere is quad-subdivided everywhere and takes displacement properly.
  const g = new THREE.SphereGeometry(0.72, detail * 2, detail)
  g.scale(1, 0.115, 1)
  const pos = g.attributes.position as THREE.BufferAttribute
  const n = mkNoise(9137)
  const col: number[] = []
  const crust = '#c88742'
  const pale = '#ecd09c'
  const char = '#1d1209'

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const r = Math.hypot(x, z)
    const a = Math.atan2(z, x)

    // irregular outline: hand stretched, never a circle
    const edge = 1 + (fbm(n, Math.cos(a) * 2.4 + 5, Math.sin(a) * 2.4 + 5, 2) - 0.5) * 0.3
    pos.setX(i, x * edge)
    pos.setZ(i, z * edge)

    // blisters, strongest on the upper face and fading out at the rim
    const blister = fbm(n, x * 8.5 + 20, z * 8.5 + 20, 3)
    const up = Math.max(0, y) / 0.083
    const inner = 1 - Math.pow(Math.min(1, r / 0.72), 4)
    pos.setY(i, y + (blister - 0.45) * 0.1 * up * inner)

    const scorch = Math.pow(Math.max(0, blister - 0.58) / 0.42, 1.5)
    const c =
      y > -0.01
        ? lerpC(pale, crust, Math.pow(blister, 1.3)).lerp(new THREE.Color(char), scorch * 0.92)
        : lerpC('#b07c3c', '#6d4a22', blister)
    col.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  pos.needsUpdate = true
  g.computeVertexNormals()
  return g
}

/* ------------------------------------------------------------- others */

function lumpy(
  base: THREE.BufferGeometry,
  amp: number,
  freq: number,
  seed: number,
  a: string,
  b: string,
  bias = 0,
) {
  const g = base
  const pos = g.attributes.position as THREE.BufferAttribute
  const n = mkNoise(seed)
  const col: number[] = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const d = fbm(n, x * freq + 11, z * freq + y * freq * 0.7 + 11, 3)
    const k = 1 + (d - 0.5) * amp
    pos.setXYZ(i, x * k, y * k, z * k)
    col.push(...lerpC(a, b, Math.pow(d + bias, 1.3)).toArray())
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  pos.needsUpdate = true
  g.computeVertexNormals()
  return g
}

/* --------------------------------------------------------------- plate */

function plateGeo(seg: number) {
  const p = [
    new THREE.Vector2(0, 0.0),
    new THREE.Vector2(0.62, 0.006),
    new THREE.Vector2(0.86, 0.026),
    new THREE.Vector2(1.0, 0.062),
    new THREE.Vector2(1.06, 0.082),
    new THREE.Vector2(1.05, 0.058),
    new THREE.Vector2(0.92, 0.02),
    new THREE.Vector2(0.5, -0.006),
    new THREE.Vector2(0, -0.008),
  ]
  const g = new THREE.LatheGeometry(p, seg)
  g.computeVertexNormals()
  return g
}

/* ---------------------------------------------------------------- dish */

function Dish({ index, detail }: { index: number; detail: number }) {
  const vc = { vertexColors: true } as const

  const bread = useMemo(() => flatbread(detail), [detail])
  const aub = useMemo(
    () =>
      lumpy(
        new THREE.SphereGeometry(0.4, detail, detail >> 1, 0, Math.PI * 2, 0, Math.PI / 2),
        0.22,
        4.5,
        4211,
        '#2a1a12',
        '#0d0906',
      ),
    [detail],
  )
  const lamb = useMemo(
    () => lumpy(new THREE.SphereGeometry(0.46, detail, detail >> 1), 0.42, 3.2, 771, '#8a4420', '#31170c'),
    [detail],
  )
  const quenelle = useMemo(
    () => lumpy(new THREE.SphereGeometry(0.32, detail, detail >> 1), 0.08, 3, 5150, '#fbf4e4', '#e9dcc2'),
    [detail],
  )
  const mound = useMemo(
    () =>
      lumpy(
        new THREE.SphereGeometry(0.48, detail, detail >> 1, 0, Math.PI * 2, 0, Math.PI / 2),
        0.16,
        7,
        330,
        '#f3cd63',
        '#c98f28',
      ),
    [detail],
  )

  const grains = useRef<THREE.InstancedMesh>(null)
  const batons = useRef<THREE.InstancedMesh>(null)
  const nGrain = detail > 24 ? 260 : 120
  const nBaton = detail > 24 ? 34 : 20

  // useLayoutEffect, not useMemo: refs are still null while rendering, so the
  // instance matrices were being written to nothing and both piles came out
  // invisible.
  useLayoutEffect(() => {
    // placement is deterministic so a reload never reshuffles the plate
    const n = mkNoise(8821)
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    if (grains.current) {
      for (let i = 0; i < nGrain; i++) {
        const a = n(i, 3) * Math.PI * 2
        const r = Math.sqrt(n(i, 9)) * 0.46
        const y = Math.sqrt(Math.max(0, 0.235 - r * r)) * 0.92
        e.set(n(i, 1) * 3, n(i, 2) * 3, n(i, 4) * 3)
        m.compose(
          new THREE.Vector3(Math.cos(a) * r, y + 0.02, Math.sin(a) * r),
          q.setFromEuler(e),
          new THREE.Vector3(1, 1, 1),
        )
        grains.current.setMatrixAt(i, m)
      }
      grains.current.instanceMatrix.needsUpdate = true
    }
    if (batons.current) {
      for (let i = 0; i < nBaton; i++) {
        const a = n(i, 7) * Math.PI * 2
        const r = Math.sqrt(n(i, 11)) * 0.42
        e.set(0.2 + n(i, 5) * 0.5, a, n(i, 6) * 0.8 - 0.4)
        m.compose(
          new THREE.Vector3(Math.cos(a) * r, 0.035 + n(i, 8) * 0.09, Math.sin(a) * r),
          q.setFromEuler(e),
          new THREE.Vector3(1, 1, 1),
        )
        batons.current.setMatrixAt(i, m)
      }
      batons.current.instanceMatrix.needsUpdate = true
    }
  }, [nGrain, nBaton, index])

  switch (index) {
    case 0:
      return (
        <mesh geometry={bread} position={[0, 0.075, 0]} rotation={[0, 0.4, 0.012]} castShadow>
          <meshStandardMaterial {...vc} roughness={0.86} metalness={0} />
        </mesh>
      )
    case 1:
      return (
        <group position={[0, 0.04, 0]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.3, 0, s * 0.06]} rotation={[0, s * 0.5, s * 0.06]}>
              <mesh geometry={aub} scale={[1, 0.72, 0.62]}>
                <meshStandardMaterial {...vc} roughness={0.62} metalness={0.04} />
              </mesh>
              <mesh position={[0, 0.005, 0]} scale={[0.86, 0.6, 0.52]} rotation={[Math.PI, 0, 0]}>
                <sphereGeometry args={[0.4, detail, detail >> 1, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial color="#d8cfae" roughness={0.5} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.16, 0.02]} rotation={[-0.2, 0.3, 0]}>
            <torusGeometry args={[0.26, 0.022, 8, 40, Math.PI * 1.4]} />
            <meshStandardMaterial color="#efe6cd" roughness={0.28} />
          </mesh>
        </group>
      )
    case 2:
      return (
        <group position={[0, 0.02, 0]}>
          <mesh geometry={mound}>
            <meshStandardMaterial {...vc} roughness={0.72} />
          </mesh>
          <instancedMesh ref={grains} args={[undefined, undefined, nGrain]} frustumCulled={false}>
            <capsuleGeometry args={[0.012, 0.03, 3, 6]} />
            <meshStandardMaterial color="#fdf3d8" roughness={0.55} />
          </instancedMesh>
        </group>
      )
    case 3:
      return (
        <group position={[0, 0.28, 0]} rotation={[0, 0.5, 0.1]}>
          <mesh geometry={lamb} scale={[1.25, 0.78, 0.95]}>
            <meshStandardMaterial {...vc} roughness={0.48} metalness={0.06} />
          </mesh>
          <mesh position={[0.5, 0.08, 0]} rotation={[0, 0, 1.3]}>
            <cylinderGeometry args={[0.045, 0.055, 0.42, 12]} />
            <meshStandardMaterial color="#efe7d2" roughness={0.6} />
          </mesh>
        </group>
      )
    case 4:
      return (
        <group position={[0, 0.02, 0]}>
          <mesh rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.52, 0.44, 0.13, detail]} />
            <meshStandardMaterial color="#1c1512" roughness={0.35} metalness={0.05} />
          </mesh>
          <instancedMesh
            ref={batons}
            args={[undefined, undefined, nBaton]}
            position={[0, 0.06, 0]}
            frustumCulled={false}
          >
            <boxGeometry args={[0.055, 0.055, 0.3]} />
            <meshStandardMaterial color="#e0728f" roughness={0.42} />
          </instancedMesh>
        </group>
      )
    default:
      return (
        <group position={[0, 0.05, 0]}>
          <mesh geometry={quenelle} scale={[1.35, 0.78, 0.9]} rotation={[0, 0.4, 0.08]}>
            <meshStandardMaterial {...vc} roughness={0.42} />
          </mesh>
          <mesh position={[0, -0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.62, detail]} />
            <meshPhysicalMaterial
              color="#c98a1e"
              roughness={0.06}
              clearcoat={1}
              clearcoatRoughness={0.03}
              metalness={0.05}
            />
          </mesh>
        </group>
      )
  }
}

/* --------------------------------------------------------------- scene */

export default function Food({
  deck,
  progress,
}: {
  deck: { i: number; t: number }
  progress: { p: number }
}) {
  const tier = perfTier()
  const reduced = prefersReducedMotion()
  const seg = tier === 'low' ? 24 : tier === 'mid' ? 40 : 64
  const detail = tier === 'low' ? 20 : tier === 'mid' ? 28 : 40
  const plate = useMemo(() => plateGeo(seg), [seg])
  const table = useRef<THREE.Group>(null)
  const clock = useRef(0)

  const i = Math.max(0, Math.min(5, deck.i))

  useFrame((_, dt) => {
    if (!reduced) clock.current += Math.min(dt, 0.05)
    if (!table.current) return
    const t = clock.current
    // the plate turns with the swipe and drifts a little on its own, the way a
    // dish does when somebody sets it down
    table.current.rotation.y = -deck.i * 0.9 - deck.t * 0.9 + (reduced ? 0 : Math.sin(t * 0.2) * 0.04)
    table.current.position.y = reduced ? 0 : Math.sin(t * 0.5) * 0.006
    table.current.rotation.x = 0.02 + progress.p * 0.06
  })

  return (
    <>
      <ambientLight intensity={0.22} />
      {/* one warm key from the left, the way a window falls on a table */}
      <directionalLight position={[-3.2, 4.2, 2.4]} intensity={2.6} color="#ffd9a3" castShadow />
      <directionalLight position={[3.4, 1.6, 2.8]} intensity={0.5} color="#8fa4bd" />
      <directionalLight position={[0.6, 1.2, -3.4]} intensity={1.1} color="#e8894a" />

      <Environment resolution={tier === 'low' ? 64 : 128} frames={1}>
        <Lightformer form="rect" intensity={5} position={[-3, 4, 3]} scale={[5, 4, 1]} rotation={[-0.5, -0.5, 0]} color="#ffe3bd" />
        <Lightformer form="rect" intensity={2} position={[4, 2, 2]} scale={[3, 4, 1]} rotation={[0, 0.8, 0]} color="#9fb3cc" />
        <Lightformer form="circle" intensity={2.4} position={[0, -2, 1]} scale={5} rotation={[1.4, 0, 0]} color="#5a3a24" />
      </Environment>

      {/* the table */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.09, 0]} receiveShadow>
        <circleGeometry args={[9, 48]} />
        <meshStandardMaterial color="#241610" roughness={0.92} metalness={0.05} />
      </mesh>
      {tier !== 'low' && (
        <ContactShadows position={[0, -0.085, 0]} scale={5} opacity={0.85} blur={1.6} far={1.2} resolution={256} color="#000000" />
      )}

      <group ref={table}>
        <mesh geometry={plate} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#14100d"
            roughness={0.3}
            clearcoat={0.7}
            clearcoatRoughness={0.25}
            metalness={0.05}
          />
        </mesh>
        <Dish index={i} detail={detail} />
      </group>
    </>
  )
}
