import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { perfTier, prefersReducedMotion } from '../../lib/device'

const SAGE_TUBE = '#4c5747'
const STEEL = '#cbc4b4'
const DIAPH = '#f0ead9'

function tube(points: [number, number, number][], r: number, seg: number, radial: number) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
  return new THREE.TubeGeometry(curve, seg, r, radial, false)
}

/**
 * A stethoscope, hanging. It is the one object nobody has to be told the
 * meaning of, which is the whole job of the first screen. It sways at eleven
 * cycles a minute, the resting breathing rate of a calm adult, so the motion
 * says the same thing the copy does.
 */
export default function Breath({
  progress,
  onPhase,
}: {
  progress: { p: number }
  onPhase?: (v: number) => void
}) {
  const tier = perfTier()
  const reduced = prefersReducedMotion()
  const root = useRef<THREE.Group>(null)
  const clock = useRef(reduced ? 2.2 : 0)

  const seg = tier === 'low' ? 24 : tier === 'mid' ? 40 : 64
  const radial = tier === 'low' ? 6 : 10

  const stem = useMemo(
    () =>
      tube(
        [
          [0, -1.32, 0.04],
          [0.06, -1.0, 0.09],
          [0.01, -0.62, 0.06],
          [-0.02, -0.24, 0.02],
          [0, -0.02, 0],
        ],
        0.052,
        seg,
        radial,
      ),
    [seg, radial],
  )

  const left = useMemo(
    () =>
      tube(
        [
          [0, -0.04, 0],
          [-0.3, 0.26, 0.03],
          [-0.56, 0.72, -0.02],
          [-0.63, 1.16, -0.1],
          [-0.5, 1.44, -0.16],
          [-0.33, 1.53, -0.18],
        ],
        0.046,
        seg,
        radial,
      ),
    [seg, radial],
  )

  const right = useMemo(
    () =>
      tube(
        [
          [0, -0.04, 0],
          [0.3, 0.26, 0.03],
          [0.56, 0.72, -0.02],
          [0.63, 1.16, -0.1],
          [0.5, 1.44, -0.16],
          [0.33, 1.53, -0.18],
        ],
        0.046,
        seg,
        radial,
      ),
    [seg, radial],
  )

  const rubber = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(SAGE_TUBE),
        roughness: 0.58,
        metalness: 0.06,
        envMapIntensity: 0.9,
      }),
    [],
  )
  const steel = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(STEEL),
        roughness: 0.28,
        metalness: 0.92,
        envMapIntensity: 1.4,
      }),
    [],
  )

  useFrame((_, dt) => {
    if (!reduced) clock.current += Math.min(dt, 0.05)
    const t = clock.current

    // 11 breaths a minute: 5.45s. Short in, long out, small pause.
    const cyc = (t % 5.45) / 5.45
    const b = cyc < 0.38 ? ease(cyc / 0.38) : 1 - ease((cyc - 0.38) / 0.62)
    onPhase?.(reduced ? 0.5 : b)

    if (root.current) {
      const p = progress.p
      const sway = reduced ? 0 : (b - 0.5) * 0.09
      root.current.rotation.z = sway
      root.current.rotation.y = -0.34 + p * 0.85 + (reduced ? 0 : Math.sin(t * 0.19) * 0.05)
      root.current.rotation.x = 0.06 - p * 0.16
      root.current.position.y = 0.16 - p * 0.55 + (reduced ? 0 : b * 0.045)
    }
  })

  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[-3, 4, 5]} intensity={1.5} color="#fff6e8" />
      <directionalLight position={[4, 1, 3]} intensity={0.5} color="#dfe6ea" />

      {/* a bright, soft room. Warm key, cool fill, nothing hard anywhere. */}
      <Environment resolution={tier === 'low' ? 64 : 128} frames={1}>
        <Lightformer form="rect" intensity={5} position={[0, 4, 4]} scale={[8, 4, 1]} rotation={[-0.5, 0, 0]} color="#fffaf0" />
        <Lightformer form="rect" intensity={3} position={[-4, 1, 3]} scale={[1.2, 6, 1]} rotation={[0, -0.8, 0]} color="#e8eef2" />
        <Lightformer form="rect" intensity={2.4} position={[4, 0.5, 2]} scale={[1.2, 6, 1]} rotation={[0, 0.8, 0]} color="#f6efe2" />
        <Lightformer form="circle" intensity={1.6} position={[0, -3.5, 2]} scale={5} rotation={[1.4, 0, 0]} color="#cfd8c6" />
      </Environment>

      <group ref={root} scale={0.78}>
        <mesh geometry={stem} material={rubber} />
        <mesh geometry={left} material={rubber} />
        <mesh geometry={right} material={rubber} />

        {/* the Y, and the sprung binaural where the two tubes meet */}
        <mesh position={[0, -0.03, 0.005]} material={steel}>
          <sphereGeometry args={[0.075, 18, 14]} />
        </mesh>
        <mesh position={[0, 0.09, 0.005]} material={steel}>
          <cylinderGeometry args={[0.032, 0.05, 0.16, 14]} />
        </mesh>

        {/* ear tips */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.33, 1.53, -0.18]} rotation={[0, 0, s * 0.6]}>
            <mesh material={steel}>
              <cylinderGeometry args={[0.036, 0.042, 0.1, 14]} />
            </mesh>
            <mesh position={[s * 0.05, 0.03, 0]} scale={[1, 0.78, 1]}>
              <sphereGeometry args={[0.062, 16, 12]} />
              <meshStandardMaterial color="#2c352a" roughness={0.85} metalness={0.02} />
            </mesh>
          </group>
        ))}

        {/* chestpiece: stem, drum, and the diaphragm you actually press */}
        <group position={[0, -1.5, 0.05]} rotation={[0.34, -0.16, 0.05]}>
          <mesh position={[0, 0.17, 0]} material={steel}>
            <cylinderGeometry args={[0.045, 0.06, 0.2, 14]} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={steel}>
            <cylinderGeometry args={[0.33, 0.34, 0.105, tier === 'low' ? 20 : 40]} />
          </mesh>
          <mesh position={[0, 0, 0.057]}>
            <circleGeometry args={[0.295, tier === 'low' ? 20 : 40]} />
            <meshStandardMaterial color={DIAPH} roughness={0.32} metalness={0.05} envMapIntensity={1.2} />
          </mesh>
          <mesh position={[0, 0, 0.059]} material={steel}>
            <ringGeometry args={[0.295, 0.335, tier === 'low' ? 20 : 40]} />
          </mesh>
          {/* the bell on the reverse */}
          <mesh position={[0, 0, -0.056]} rotation={[Math.PI / 2, 0, 0]} material={steel}>
            <cylinderGeometry args={[0.15, 0.2, 0.06, 24]} />
          </mesh>
        </group>
      </group>
    </>
  )
}

function ease(x: number) {
  const c = Math.max(0, Math.min(1, x))
  return c * c * (3 - 2 * c)
}
