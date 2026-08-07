import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { FLOORS, FLOOR_H, type Plan } from './plans'
import { perfTier, prefersReducedMotion } from '../../lib/device'

const INK = '#0c0c0c'
const PLASTER = '#e9e7e1'
const STONE = '#b0a392'

function shapeOf(outline: [number, number][]) {
  const s = new THREE.Shape()
  outline.forEach(([x, z], i) => (i ? s.lineTo(x, z) : s.moveTo(x, z)))
  s.closePath()
  return s
}

/** Walk the outline and drop a mullion every ~220mm. Vertical rhythm on the
 *  glazing is most of what separates a building from a stack of slabs. */
function mullions(plan: Plan, inset: number, step = 0.215) {
  const out: { x: number; z: number; ry: number }[] = []
  const pts = plan.outline.map(([x, z]) => [x * (1 - inset), z * (1 - inset)] as [number, number])
  for (let i = 0; i < pts.length; i++) {
    const [x1, z1] = pts[i]
    const [x2, z2] = pts[(i + 1) % pts.length]
    const dx = x2 - x1
    const dz = z2 - z1
    const len = Math.hypot(dx, dz)
    const n = Math.max(2, Math.round(len / step))
    const ry = Math.atan2(dz, dx)
    for (let k = 0; k <= n; k++) {
      const t = k / n
      out.push({ x: x1 + dx * t, z: z1 + dz * t, ry })
    }
  }
  return out
}

function slabGeo(plan: Plan, depth: number, inset: number) {
  const pts = plan.outline.map(([x, z]) => [x * (1 - inset), z * (1 - inset)] as [number, number])
  const g = new THREE.ExtrudeGeometry(shapeOf(pts), { depth, bevelEnabled: false })
  g.rotateX(-Math.PI / 2)
  return g
}

/**
 * The plan is the building. At the top of the page every plate is lying on the
 * ground in the same place, which is exactly what a stacked plan drawing is;
 * scrolling lifts them into their real heights.
 */
export default function Massing({
  progress,
  focus,
}: {
  progress: { p: number }
  focus: { floor: number; smooth: number }
}) {
  const tier = perfTier()
  const reduced = prefersReducedMotion()
  const { camera } = useThree()
  const group = useRef<THREE.Group>(null)
  const plates = useRef<(THREE.Group | null)[]>([])
  const camPos = useRef(new THREE.Vector3(0, 9.4, 0.02))
  const look = useRef(new THREE.Vector3())

  const geos = useMemo(() => {
    const cache = new Map<string, { slab: THREE.BufferGeometry; glass: THREE.BufferGeometry }>()
    for (const f of FLOORS) {
      if (cache.has(f.plan.key)) continue
      cache.set(f.plan.key, {
        slab: slabGeo(f.plan, 0.055, 0),
        glass: slabGeo(f.plan, FLOOR_H - 0.09, 0.055),
      })
    }
    return cache
  }, [])

  const mull = useMemo(() => {
    const cache = new Map<string, { x: number; z: number; ry: number }[]>()
    for (const f of FLOORS) {
      if (!cache.has(f.plan.key)) cache.set(f.plan.key, mullions(f.plan, 0.05, tier === 'low' ? 0.3 : 0.168))
    }
    return cache
  }, [tier])
  const mullRefs = useRef<(THREE.InstancedMesh | null)[]>([])

  const edges = useMemo(() => {
    const cache = new Map<string, THREE.BufferGeometry>()
    for (const f of FLOORS) {
      if (cache.has(f.plan.key)) continue
      const g = slabGeo(f.plan, 0.002, 0)
      cache.set(f.plan.key, new THREE.EdgesGeometry(g, 20))
    }
    return cache
  }, [])

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    FLOORS.forEach((f, i) => {
      const im = mullRefs.current[i]
      if (!im) return
      mull.get(f.plan.key)!.forEach((p, k) => {
        m.compose(
          new THREE.Vector3(p.x, 0, p.z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -p.ry, 0)),
          new THREE.Vector3(1, 1, 1),
        )
        im.setMatrixAt(k, m)
      })
      im.instanceMatrix.needsUpdate = true
    })
  }, [mull])

  // p, x, y, z, lookY
  // The building never turns. The camera does, and at 0.6 it is standing in the
  // courtyard void, inside the envelope but not inside any solid.
  const CAM: [number, number, number, number, number][] = [
    [0.0, 4.4, 0.95, 9.2, 2.35],
    [0.16, 1.8, 6.6, 4.6, 0.9],
    [0.3, 0.0, 9.4, 0.02, 0.0],
    [0.46, 5.6, 2.4, 5.4, 1.5],
    [0.62, -2.05, 1.5, 1.62, 1.62],
    [0.8, -5.2, 2.9, -3.8, 1.6],
    [1.0, 6.6, 2.6, 6.8, 1.7],
  ]

  /** Built, then taken apart into the plan, then built again. */
  const riseAt = (p: number) => {
    if (p < 0.1) return 1
    if (p < 0.26) return 1 - (p - 0.1) / 0.16
    if (p < 0.46) return (p - 0.26) / 0.2
    return 1
  }

  useFrame((_, dt) => {
    focus.smooth += (focus.floor - focus.smooth) * (1 - Math.pow(0.004, Math.min(dt, 0.05)))

    const p = reduced ? 0.46 : progress.p
    const rise = reduced ? 1 : riseAt(p)

    plates.current.forEach((g, i) => {
      if (!g) return
      const t = THREE.MathUtils.clamp(rise * 1.34 - i * 0.028, 0, 1)
      const e = 1 - Math.pow(1 - t, 4)
      g.position.y = e * i * FLOOR_H
      g.scale.y = 0.06 + e * 0.94
      // until a plate lifts it is a drawing, not a solid: outline only
      // until a plate lifts it is a drawing, not a solid: outline only. The
      // mullions wait longer still, or a collapsed plate reads as confetti.
      const solid = t > 0.03
      if (g.children[0]) g.children[0].visible = solid
      if (g.children[1]) g.children[1].visible = solid
      if (g.children[2]) g.children[2].visible = t > 0.45
    })

    if (reduced) {
      camera.position.set(4.6, 1.4, 7.2)
      camera.lookAt(0, 1.5, 0)
      return
    }

    let i = 0
    while (i < CAM.length - 2 && p > CAM[i + 1][0]) i++
    const a = CAM[i]
    const b = CAM[i + 1]
    const t = THREE.MathUtils.clamp((p - a[0]) / (b[0] - a[0]), 0, 1)
    const e = t * t * (3 - 2 * t)
    const focusLift = focus.smooth * FLOOR_H * 0.55
    camPos.current.set(
      THREE.MathUtils.lerp(a[1], b[1], e),
      THREE.MathUtils.lerp(a[2], b[2], e) + focusLift,
      THREE.MathUtils.lerp(a[3], b[3], e),
    )
    camera.position.lerp(camPos.current, 1 - Math.pow(0.002, dt))
    look.current.set(0, THREE.MathUtils.lerp(a[4], b[4], e) + focus.smooth * FLOOR_H * 0.85, 0)
    camera.lookAt(look.current)

  })

  return (
    <>
      <ambientLight intensity={0.62} />
      <hemisphereLight args={['#ffffff', '#8d8579', 0.7]} />
      <directionalLight position={[-6, 9, 4]} intensity={2.1} color="#fffaf0" />
      <directionalLight position={[7, 3, -5]} intensity={0.5} color="#cfd6de" />
      <directionalLight position={[-2, 2, 6]} intensity={0.8} color="#ffffff" />

      {/* ground, kerb, and the neighbours. Without something around it a tower
          is a paperweight: context is what gives it a size. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[26, tier === 'low' ? 24 : 48]} />
        <meshStandardMaterial color="#e6e5e0" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 3.2]}>
        <planeGeometry args={[34, 2.4]} />
        <meshStandardMaterial color="#d3d2cd" roughness={0.98} />
      </mesh>
      {(
        [
          [-5.4, 1.9, -1.6, 2.6, 2.4],
          [5.6, 1.5, -2.4, 2.8, 3.0],
          [-6.2, 1.2, 3.4, 2.2, 2.2],
          [6.8, 2.3, 2.6, 2.4, 2.6],
          [0.4, 0.9, -6.4, 5.0, 3.2],
        ] as [number, number, number, number, number][]
      ).map(([x, h, z, w, d], i) => (
        <mesh key={i} position={[x, h / 2, z]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={i % 2 ? '#d8d6d0' : '#cbc9c2'} roughness={0.94} />
        </mesh>
      ))}
      {/* people, at 1.8 m against a 3.15 m floor. The only true scale cue here. */}
      {(
        [
          [1.5, 2.9],
          [1.95, 3.15],
          [-1.2, 2.75],
          [-2.4, 3.3],
          [2.9, 2.6],
          [-0.3, 3.5],
          [3.6, 3.05],
        ] as [number, number][]
      ).map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.036, 0.028, 0.18, 7]} />
            <meshStandardMaterial color="#5f5c56" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.215, 0]}>
            <sphereGeometry args={[0.042, 8, 6]} />
            <meshStandardMaterial color="#4b4842" roughness={0.95} />
          </mesh>
        </group>
      ))}

      <group ref={group} rotation={[0, -0.35, 0]}>
        {FLOORS.map((f, i) => {
          const g = geos.get(f.plan.key)!
          const on = Math.abs(focus.floor - i) < 0.5
          return (
            <group key={i} ref={(el) => (plates.current[i] = el)}>
              <mesh geometry={g.slab} position={[0, FLOOR_H - 0.055, 0]}>
                <meshStandardMaterial color={PLASTER} roughness={0.92} metalness={0} />
              </mesh>
              <mesh geometry={g.glass} position={[0, 0.02, 0]}>
                <meshStandardMaterial
                  color={on ? STONE : INK}
                  roughness={on ? 0.85 : 0.35}
                  metalness={on ? 0 : 0.25}
                />
              </mesh>
              <instancedMesh
                ref={(el) => (mullRefs.current[i] = el)}
                args={[undefined, undefined, mull.get(f.plan.key)!.length]}
                position={[0, 0.03, 0]}
                frustumCulled={false}
              >
                <boxGeometry args={[0.027, FLOOR_H - 0.13, 0.042]} />
                <meshStandardMaterial color={PLASTER} roughness={0.9} />
              </instancedMesh>
              <lineSegments geometry={edges.get(f.plan.key)!} position={[0, FLOOR_H - 0.05, 0]}>
                <lineBasicMaterial color="#0c0c0c" transparent opacity={on ? 1 : 0.85} />
              </lineSegments>
            </group>
          )
        })}
      </group>
    </>
  )
}
