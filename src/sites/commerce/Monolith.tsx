import { useMemo, useRef, useLayoutEffect } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { brushedRoughness, ceramicRoughness } from './textures'
import { stepSpin, type Spin } from './spin'
import { perfTier, prefersReducedMotion } from '../../lib/device'

const W = 1.5
const H = 2.55
const D = 1.0
const ACCENT = '#ff4a1c'

function roundedSlab(w: number, h: number, d: number, r: number, curve: number) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: curve,
    bevelSize: curve,
    bevelSegments: 4,
    curveSegments: 10,
  })
  g.translate(0, 0, -d / 2)
  g.computeVertexNormals()
  return g
}

/** Hex-packed perforation centres inside a rounded window. */
function grillePoints(w: number, h: number, gap: number) {
  const pts: [number, number][] = []
  const rows = Math.floor(h / (gap * 0.866))
  const cols = Math.floor(w / gap)
  for (let j = 0; j <= rows; j++) {
    const y = -h / 2 + j * gap * 0.866
    const off = j % 2 ? gap / 2 : 0
    for (let i = 0; i <= cols; i++) {
      const x = -w / 2 + i * gap + off
      if (Math.abs(x) > w / 2) continue
      // soften the corners so the field reads as a rounded window
      const cx = Math.abs(x) / (w / 2)
      const cy = Math.abs(y) / (h / 2)
      if (Math.pow(cx, 6) + Math.pow(cy, 6) > 1) continue
      pts.push([x, y])
    }
  }
  return pts
}

export default function Monolith({
  spin,
  progress,
}: {
  spin: Spin
  progress: { p: number }
}) {
  const tier = perfTier()
  const reduced = prefersReducedMotion()
  const inner = useRef<THREE.Group>(null)
  const outer = useRef<THREE.Group>(null)
  const camTarget = useRef(new THREE.Vector3())
  const { camera } = useThree()

  const geo = useMemo(() => roundedSlab(W, H, D, 0.12, 0.035), [])
  const plate = useMemo(() => roundedSlab(W - 0.19, H - 0.19, 0.06, 0.06, 0.012), [])
  const rough = useMemo(() => brushedRoughness(), [])
  const cRough = useMemo(() => ceramicRoughness(), [])

  const gap = tier === 'low' ? 0.15 : tier === 'mid' ? 0.115 : 0.092
  const holes = useMemo(() => grillePoints(W - 0.42, H - 0.5, gap), [gap])
  const holeRef = useRef<THREE.InstancedMesh>(null)

  const knurlCount = tier === 'low' ? 0 : 26
  const knurlRef = useRef<THREE.InstancedMesh>(null)

  const ventRef = useRef<THREE.InstancedMesh>(null)
  const vents = 14

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))
    const s = new THREE.Vector3(1, 1, 1)

    if (holeRef.current) {
      holes.forEach(([x, y], i) => {
        m.compose(new THREE.Vector3(x, y, D / 2 + 0.03), q, s)
        holeRef.current!.setMatrixAt(i, m)
      })
      holeRef.current.instanceMatrix.needsUpdate = true
    }

    if (knurlRef.current) {
      // teeth around the rim: ring lies in the plane normal to the wheel axis
      for (let i = 0; i < knurlCount; i++) {
        const a = (i / knurlCount) * Math.PI * 2
        m.compose(
          new THREE.Vector3(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)),
          new THREE.Vector3(1, 1, 1),
        )
        knurlRef.current.setMatrixAt(i, m)
      }
      knurlRef.current.instanceMatrix.needsUpdate = true
    }

    if (ventRef.current) {
      for (let i = 0; i < vents; i++) {
        m.compose(
          new THREE.Vector3(0, (i - (vents - 1) / 2) * 0.118 - 0.1, 0),
          new THREE.Quaternion(),
          new THREE.Vector3(1, 1, 1),
        )
        ventRef.current.setMatrixAt(i, m)
      }
      ventRef.current.instanceMatrix.needsUpdate = true
    }
  }, [holes, knurlCount])

  // Camera stations. Scroll walks the camera through Z past the object,
  // it does not slide layers around in 2D.
  const STATIONS: [number, number, number, number][] = [
    // progress, x, y, z
    [0.0, 0.0, 0.1, 10.0],
    [0.3, -0.15, 0.05, 7.2],
    [0.56, 1.45, 0.85, 3.45],
    [0.79, 2.9, 0.35, 1.2],
    [1.0, 1.95, 0.2, -6.4],
  ]

  useFrame((_, dt) => {
    stepSpin(spin, dt)
    // REST: every face is presented three-quarter, never flat-on. The snap
    // still lands on exact quarter turns, it just lands them at product-shot angle.
    if (inner.current) inner.current.rotation.y = spin.angle - 0.42

    if (reduced) {
      camera.position.set(0, 0.1, 10.0)
      camera.lookAt(0, 0.35, 0)
      if (outer.current) {
        outer.current.rotation.set(0.05, 0, 0)
        outer.current.position.set(0, 1.55, 0)
      }
      return
    }

    const p = progress.p
    let i = 0
    while (i < STATIONS.length - 2 && p > STATIONS[i + 1][0]) i++
    const [p0, x0, y0, z0] = STATIONS[i]
    const [p1, x1, y1, z1] = STATIONS[i + 1]
    const t = THREE.MathUtils.clamp((p - p0) / (p1 - p0), 0, 1)
    const e = t * t * (3 - 2 * t)
    camTarget.current.set(
      THREE.MathUtils.lerp(x0, x1, e),
      THREE.MathUtils.lerp(y0, y1, e),
      THREE.MathUtils.lerp(z0, z1, e),
    )
    camera.position.lerp(camTarget.current, 1 - Math.pow(0.001, dt))
    camera.lookAt(0, THREE.MathUtils.lerp(0.35, 0.05, THREE.MathUtils.clamp(p * 2.2, 0, 1)), 0)

    if (import.meta.env.DEV) {
      const w = window as unknown as Record<string, any>
      if (w.__dbg) w.__dbg.cam = camera.position.toArray().map((n: number) => +n.toFixed(2))
    }

    if (outer.current) {
      outer.current.rotation.x = 0.05 - p * 0.07
      // rides high while the hero type owns the lower half, then centres
      outer.current.position.y = 1.55 - THREE.MathUtils.clamp(p * 3.4, 0, 1) * 1.55
    }
  })

  const metal = {
    color: '#cbc4b8',
    metalness: 0.86,
    roughness: 0.33,
    roughnessMap: rough,
    envMapIntensity: 1.5,
  }

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[-4, 5, 6]} intensity={2.6} color="#fff6ea" />
      <directionalLight position={[5, 1.5, 3]} intensity={0.9} color="#b9c6d8" />
      <directionalLight position={[2, -1, -5]} intensity={1.2} color={ACCENT} />
      {/* the object turns, so the far side needs its own key or half the
          interaction lands on an unlit face */}
      <directionalLight position={[-3, 3.5, -6]} intensity={2.0} color="#ece7de" />

      {/* The shell is metal, so the environment IS its lighting. Four sources,
          placed like a real product table: soft box above-front, cool bounce
          left, hard accent strip raking the right edge, warm floor bounce. */}
      <Environment resolution={tier === 'low' ? 64 : 128} frames={1}>
        <Lightformer form="rect" intensity={6.5} position={[0, 4.2, 4.5]} scale={[9, 4, 1]} rotation={[-0.55, 0, 0]} color="#fff4e6" />
        <Lightformer form="rect" intensity={5} position={[-5, 1.2, 2.5]} scale={[1.4, 7, 1]} rotation={[0, -1.0, 0]} color="#b9c8dc" />
        <Lightformer form="rect" intensity={9} position={[3.6, 0.2, -5.2]} scale={[0.4, 6, 1]} rotation={[0, 2.5, 0]} color={ACCENT} />
        <Lightformer form="rect" intensity={3.5} position={[2.2, 2.6, 3.2]} scale={[2.4, 2.4, 1]} rotation={[-0.2, 0.6, 0]} color="#ffffff" />
        <Lightformer form="circle" intensity={2.2} position={[0, -4, 1.5]} scale={6} rotation={[1.45, 0, 0]} color="#6b5a49" />
        <Lightformer form="rect" intensity={4} position={[-2.5, 3, -5]} scale={[5, 3, 1]} rotation={[0.5, 3.0, 0]} color="#d8e0ea" />
      </Environment>

      <group ref={outer} scale={0.82}>
        <group ref={inner}>
          {/* body: milled aluminium shell */}
          <mesh geometry={geo}>
            <meshStandardMaterial {...metal} />
          </mesh>

          {/* FACE 0 — acoustic plate, matte ceramic-filled */}
          <mesh geometry={plate} position={[0, 0, D / 2 - 0.005]}>
            <meshStandardMaterial
              color="#33302a"
              metalness={0.45}
              roughness={0.52}
              roughnessMap={cRough}
            />
          </mesh>
          <instancedMesh
            ref={holeRef}
            args={[undefined, undefined, holes.length]}
            frustumCulled={false}
          >
            <cylinderGeometry args={[0.026, 0.026, 0.05, 6]} />
            <meshStandardMaterial color="#0b0a09" metalness={0.4} roughness={0.55} />
          </instancedMesh>
          {/* indicator */}
          <mesh position={[0, -H / 2 + 0.22, D / 2 + 0.035]}>
            <circleGeometry args={[0.028, 16]} />
            <meshBasicMaterial color={ACCENT} />
          </mesh>

          {/* FACE 1 — left flank: extraction vents */}
          <instancedMesh
            ref={ventRef}
            args={[undefined, undefined, vents]}
            position={[-(W / 2 + 0.035) - 0.004, 0, 0]}
            frustumCulled={false}
          >
            <boxGeometry args={[0.03, 0.05, 0.7]} />
            <meshStandardMaterial color="#100e0c" metalness={0.5} roughness={0.75} />
          </instancedMesh>

          {/* FACE 2 — rear: the ceramic mass disc is the whole story here, so it
              is an applied part sitting proud of the shell, not a printed panel */}
          <group position={[0, 0, -(D / 2 + 0.035)]}>
            <mesh position={[0, 0.5, -0.03]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.42, 0.4, 0.07, 40]} />
              <meshStandardMaterial
                color="#ded5c8"
                metalness={0}
                roughness={0.68}
                roughnessMap={cRough}
              />
            </mesh>
            <mesh position={[0, 0.5, -0.068]} rotation={[0, Math.PI, 0]}>
              <ringGeometry args={[0.415, 0.45, 40]} />
              <meshBasicMaterial color={ACCENT} />
            </mesh>
            {/* bass port, a real tube you can see down */}
            <mesh position={[0, -0.62, -0.03]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.2, 0.2, 0.24, 28, 1, true]} />
              <meshStandardMaterial
                color="#0d0c0b"
                side={THREE.DoubleSide}
                roughness={0.85}
                metalness={0.3}
              />
            </mesh>
            <mesh position={[0, -0.62, -0.008]} rotation={[0, Math.PI, 0]}>
              <ringGeometry args={[0.2, 0.235, 28]} />
              <meshStandardMaterial color="#6d675f" metalness={0.9} roughness={0.35} />
            </mesh>
            {/* connector recess */}
            <mesh position={[0, -1.06, -0.004]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.62, 0.16]} />
              <meshStandardMaterial color="#131110" roughness={0.8} metalness={0.4} />
            </mesh>
            <mesh position={[-0.13, -1.06, -0.012]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.16, 0.05]} />
              <meshStandardMaterial color="#8a847c" metalness={1} roughness={0.3} />
            </mesh>
            <mesh position={[0.13, -1.06, -0.012]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.09, 0.09]} />
              <meshStandardMaterial color="#8a847c" metalness={1} roughness={0.3} />
            </mesh>
          </group>

          {/* FACE 3 — right flank: knurled level wheel */}
          <group position={[W / 2 + 0.07, 0.35, 0]} rotation={[0, 0, Math.PI / 2]}>
            <mesh>
              <cylinderGeometry args={[0.3, 0.29, 0.2, 28]} />
              <meshStandardMaterial color="#d6cfc4" metalness={0.9} roughness={0.22} roughnessMap={rough} envMapIntensity={1.8} />
            </mesh>
            {knurlCount > 0 && (
              <instancedMesh
                ref={knurlRef}
                args={[undefined, undefined, knurlCount]}
                frustumCulled={false}
              >
                <boxGeometry args={[0.032, 0.2, 0.055]} />
                <meshStandardMaterial color="#a49d93" metalness={0.9} roughness={0.4} envMapIntensity={1.6} />
              </instancedMesh>
            )}
            {/* index mark: the only way to read the wheel's position */}
            <mesh position={[0.185, 0.101, 0]}>
              <boxGeometry args={[0.1, 0.012, 0.022]} />
              <meshBasicMaterial color={ACCENT} />
            </mesh>
          </group>
          {/* etched serial block on the same flank */}
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[W / 2 + 0.004, -0.72 - i * 0.1, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.42 - i * 0.13, 0.022]} />
              <meshStandardMaterial color="#5d5850" roughness={0.9} />
            </mesh>
          ))}
          {/* engraved seam, wraps the shell */}
          <mesh position={[0, -H / 2 + 0.52, 0]}>
            <boxGeometry args={[W + 0.012, 0.012, D + 0.012]} />
            <meshStandardMaterial color="#3a352f" metalness={0.9} roughness={0.6} />
          </mesh>
        </group>
      </group>
    </>
  )
}
