import { useMemo, useRef } from 'react'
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

  const edges = useMemo(() => {
    const cache = new Map<string, THREE.BufferGeometry>()
    for (const f of FLOORS) {
      if (cache.has(f.plan.key)) continue
      const g = slabGeo(f.plan, 0.002, 0)
      cache.set(f.plan.key, new THREE.EdgesGeometry(g, 20))
    }
    return cache
  }, [])

  // p, x, y, z, lookY
  // The building never turns. The camera does, and at 0.6 it is standing in the
  // courtyard void, inside the envelope but not inside any solid.
  const CAM: [number, number, number, number, number][] = [
    [0.0, 0.0, 9.4, 0.02, 0.0],
    [0.22, 3.2, 6.2, 4.6, 0.9],
    [0.42, 5.4, 2.3, 5.2, 1.5],
    [0.6, -2.05, 1.5, 1.62, 1.62],
    [0.78, -5.0, 2.8, -3.6, 1.6],
    [1.0, 6.4, 2.5, 6.6, 1.7],
  ]

  useFrame((_, dt) => {
    focus.smooth += (focus.floor - focus.smooth) * (1 - Math.pow(0.004, Math.min(dt, 0.05)))

    const p = reduced ? 0.42 : progress.p
    const rise = reduced ? 1 : p

    plates.current.forEach((g, i) => {
      if (!g) return
      const t = THREE.MathUtils.clamp((rise - 0.06 - i * 0.018) / 0.28, 0, 1)
      const e = 1 - Math.pow(1 - t, 4)
      g.position.y = e * i * FLOOR_H
      g.scale.y = 0.06 + e * 0.94
      // until a plate lifts it is a drawing, not a solid: outline only
      const solid = t > 0.03
      const slab = g.children[0] as THREE.Mesh
      const glass = g.children[1] as THREE.Mesh
      if (slab) slab.visible = solid
      if (glass) glass.visible = solid
    })

    if (reduced) {
      camera.position.set(5.4, 2.6, 6.2)
      camera.lookAt(0, 1.5, 0)
      if (group.current) group.current.rotation.y = -0.5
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

      {/* ground: a single plane, the same tone as the page */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[16, tier === 'low' ? 24 : 48]} />
        <meshBasicMaterial color="#f2f1ed" />
      </mesh>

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
              <lineSegments geometry={edges.get(f.plan.key)!} position={[0, FLOOR_H - 0.05, 0]}>
                <lineBasicMaterial color="#0c0c0c" transparent opacity={on ? 1 : 0.62} />
              </lineSegments>
            </group>
          )
        })}
      </group>
    </>
  )
}
