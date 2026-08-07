import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { brushedRoughness, ceramicRoughness } from './textures'
import { stepSpin, type Spin } from './spin'
import { perfTier, prefersReducedMotion } from '../../lib/device'

const ACCENT = '#ff4a1c'
const CUP_X = 1.04

/** Ear-cup shell as a lathe. Read bottom-up: rim, straight wall, shoulder,
 *  dome, centre. The shoulder break is what stops it looking like a tin. */
function cupProfile() {
  const pts: THREE.Vector2[] = []
  const add = (r: number, y: number) => pts.push(new THREE.Vector2(r, y))
  add(0.64, -0.2)
  add(0.645, -0.05)
  add(0.64, 0.06)
  add(0.62, 0.13)
  add(0.57, 0.185)
  add(0.47, 0.225)
  add(0.33, 0.25)
  add(0.17, 0.262)
  add(0, 0.265)
  return pts
}

export default function Headphones({
  spin,
  progress,
  paint,
}: {
  spin: Spin
  progress: { p: number }
  paint: { shell: string; pad: string }
}) {
  const tier = perfTier()
  const reduced = prefersReducedMotion()
  const inner = useRef<THREE.Group>(null)
  const outer = useRef<THREE.Group>(null)
  const fit = useRef(0.9)
  const camTarget = useRef(new THREE.Vector3())
  const lookAt = useRef(new THREE.Vector3())
  const { camera } = useThree()

  const seg = tier === 'low' ? 20 : tier === 'mid' ? 32 : 48
  const cup = useMemo(() => new THREE.LatheGeometry(cupProfile(), seg), [seg])

  const band = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-CUP_X, 0.02, 0),
      new THREE.Vector3(-CUP_X - 0.02, 0.62, 0),
      new THREE.Vector3(-0.78, 1.28, 0),
      new THREE.Vector3(0, 1.56, 0),
      new THREE.Vector3(0.78, 1.28, 0),
      new THREE.Vector3(CUP_X + 0.02, 0.62, 0),
      new THREE.Vector3(CUP_X, 0.02, 0),
    ])
    return new THREE.TubeGeometry(curve, tier === 'low' ? 40 : 80, 0.062, seg >> 1, false)
  }, [seg, tier])

  const padTop = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, 1.35, 0),
      new THREE.Vector3(0, 1.62, 0),
      new THREE.Vector3(0.62, 1.35, 0),
    ])
    return new THREE.TubeGeometry(curve, tier === 'low' ? 20 : 40, 0.115, seg >> 1, false)
  }, [seg, tier])

  const cable = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-CUP_X, -0.6, 0),
      new THREE.Vector3(-CUP_X - 0.14, -1.08, 0.16),
      new THREE.Vector3(-CUP_X + 0.02, -1.62, 0.34),
      new THREE.Vector3(-CUP_X - 0.3, -2.1, 0.28),
      new THREE.Vector3(-CUP_X - 0.62, -2.42, 0.06),
    ])
    return new THREE.TubeGeometry(curve, tier === 'low' ? 24 : 56, 0.032, 8, false)
  }, [tier])

  const rough = useMemo(() => brushedRoughness(256, 0.26, 0.2), [])
  const softRough = useMemo(() => ceramicRoughness(128, 0.88), [])

  // p, camX, camY, camZ, lookY
  const STATIONS: [number, number, number, number, number][] = [
    [0.0, 0.0, 0.05, 8.6, 0.3],
    [0.16, -0.15, 0.0, 6.6, 0.15],
    [0.34, 1.65, 0.1, 2.5, 0.1],
    [0.5, 0.2, 1.5, 1.7, 1.35],
    [0.66, -1.75, -0.25, 2.1, -0.05],
    [0.82, -0.7, 0.45, 5.9, 0.2],
    [1.0, 1.6, 0.2, -5.4, 0.25],
  ]

  useFrame((_, dt) => {
    // paint cross-fades rather than cuts, so a colourway tap reads as one object
    // being resprayed instead of two objects being swapped
    const k = 1 - Math.pow(0.004, Math.min(dt, 0.05))
    shellMat.color.lerp(target.set(paint.shell), k)
    padMat.color.lerp(target.set(paint.pad), k)

    stepSpin(spin, dt)
    // REST: face 0 is the profile, the silhouette everyone already knows.
    const theta = spin.angle - 1.25
    if (inner.current) inner.current.rotation.y = theta

    // A pair of headphones is three times wider face-on than in profile, and a
    // phone is narrow. So the object dollies to fit its own footprint as it
    // turns, instead of being cropped at the front and lost at the side.
    const footprint = Math.abs(Math.cos(theta)) * 3.42 + Math.abs(Math.sin(theta)) * 1.45
    const fitTarget = THREE.MathUtils.clamp(2.02 / footprint, 0.5, 0.98)
    fit.current = THREE.MathUtils.lerp(fit.current, fitTarget, 1 - Math.pow(0.002, dt))
    if (outer.current) outer.current.scale.setScalar(fit.current)

    if (reduced) {
      camera.position.set(0.55, 0.35, 8.4)
      camera.lookAt(0, 0.45, 0)
      if (outer.current) {
        outer.current.rotation.set(0.04, 0, 0)
        outer.current.position.set(0, 1.0, 0)
        outer.current.scale.setScalar(fit.current)
      }
      return
    }

    const p = progress.p
    let i = 0
    while (i < STATIONS.length - 2 && p > STATIONS[i + 1][0]) i++
    const a = STATIONS[i]
    const b = STATIONS[i + 1]
    const t = THREE.MathUtils.clamp((p - a[0]) / (b[0] - a[0]), 0, 1)
    const e = t * t * (3 - 2 * t)
    camTarget.current.set(
      THREE.MathUtils.lerp(a[1], b[1], e),
      THREE.MathUtils.lerp(a[2], b[2], e),
      THREE.MathUtils.lerp(a[3], b[3], e),
    )
    lookAt.current.lerp(
      lookAt.current.set(0, THREE.MathUtils.lerp(a[4], b[4], e), 0),
      1,
    )
    camera.position.lerp(camTarget.current, 1 - Math.pow(0.0015, dt))
    camera.lookAt(lookAt.current)

    if (outer.current) {
      outer.current.rotation.x = 0.04 - p * 0.05
      outer.current.position.y = 1.0 - THREE.MathUtils.clamp(p * 6, 0, 1) * 1.0
    }
  })

  // colourway is applied on the material, not by swapping meshes, so a change
  // lands mid-spin without a frame of the wrong colour
  const shellMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(paint.shell),
        metalness: 0.15,
        roughness: 0.72,
        roughnessMap: softRough,
        envMapIntensity: 1.1,
      }),
    // paint is mutable on purpose; the colour is driven in the frame loop below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [softRough],
  )
  const padMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(paint.pad),
        metalness: 0.02,
        roughness: 0.95,
        roughnessMap: softRough,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [softRough],
  )
  const target = useMemo(() => new THREE.Color(), [])
  const metal = {
    color: '#cdc6ba',
    metalness: 0.92,
    roughness: 0.26,
    roughnessMap: rough,
    envMapIntensity: 1.6,
  }

  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[-4, 5, 6]} intensity={2.2} color="#fff5e9" />
      <directionalLight position={[5, 1.5, 3]} intensity={0.8} color="#b8c6d8" />
      <directionalLight position={[-3, 3.5, -6]} intensity={1.8} color="#ece7de" />
      <directionalLight position={[2, -1, -5]} intensity={1.1} color={ACCENT} />

      <Environment resolution={tier === 'low' ? 64 : 128} frames={1}>
        <Lightformer form="rect" intensity={6} position={[0, 4.2, 4.5]} scale={[9, 4, 1]} rotation={[-0.55, 0, 0]} color="#fff4e6" />
        <Lightformer form="rect" intensity={4.5} position={[-5, 1.2, 2.5]} scale={[1.4, 7, 1]} rotation={[0, -1.0, 0]} color="#b9c8dc" />
        <Lightformer form="rect" intensity={9} position={[3.6, 0.2, -5.2]} scale={[0.4, 6, 1]} rotation={[0, 2.5, 0]} color={ACCENT} />
        <Lightformer form="rect" intensity={3} position={[2.2, 2.6, 3.2]} scale={[2.4, 2.4, 1]} rotation={[-0.2, 0.6, 0]} color="#ffffff" />
        <Lightformer form="rect" intensity={3.5} position={[-2.5, 3, -5]} scale={[5, 3, 1]} rotation={[0.5, 3.0, 0]} color="#d8e0ea" />
        <Lightformer form="circle" intensity={1.8} position={[0, -4, 1.5]} scale={6} rotation={[1.45, 0, 0]} color="#6b5a49" />
      </Environment>

      <group ref={outer}>
        <group ref={inner}>
          {/* headband: steel core, then the padded crown sitting on top of it */}
          <mesh geometry={band}>
            <meshStandardMaterial {...metal} />
          </mesh>
          <mesh geometry={padTop} material={padMat} />
          {/* extension scale, the detail that says these adjust */}
          {[-1, 1].map((s) => (
            <group key={s}>
              {[0, 1, 2].map((i) => (
                <mesh key={i} position={[s * (CUP_X + 0.03), 0.72 - i * 0.13, 0.055]}>
                  <boxGeometry args={[0.075, 0.014, 0.014]} />
                  <meshStandardMaterial color="#8f8a80" metalness={0.9} roughness={0.4} />
                </mesh>
              ))}
              {/* yoke */}
              <mesh position={[s * CUP_X, 0.13, 0]}>
                <cylinderGeometry args={[0.075, 0.075, 0.16, 16]} />
                <meshStandardMaterial {...metal} />
              </mesh>
            </group>
          ))}

          {[-1, 1].map((s) => (
            // cup axis points outward, so the pads face each other the way they
            // do on a head and the outer disc is what you see in profile
            <group key={s} position={[s * CUP_X, -0.18, 0]} rotation={[0, 0, (-s * Math.PI) / 2]}>
              {/* shell */}
              <mesh geometry={cup} material={shellMat} />
              {/* machined outer disc + accent ring */}
              <mesh position={[0, 0.268, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.3, seg]} />
                <meshStandardMaterial {...metal} />
              </mesh>
              <mesh position={[0, 0.272, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.3, 0.325, seg]} />
                <meshBasicMaterial color={ACCENT} />
              </mesh>
              <mesh position={[0.17, 0.276, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.028, 12]} />
                <meshStandardMaterial color="#0d0c0b" roughness={0.6} />
              </mesh>
              {/* rim band */}
              <mesh position={[0, -0.13, 0]}>
                <cylinderGeometry args={[0.652, 0.652, 0.05, seg]} />
                <meshStandardMaterial {...metal} />
              </mesh>
              {/* ear pad: squashed torus, the softest thing in the frame */}
              <mesh
                position={[0, -0.34, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[1, 1.12, 0.62]}
                material={padMat}
              >
                <torusGeometry args={[0.47, 0.19, tier === 'low' ? 8 : 14, seg]} />
              </mesh>
              <mesh position={[0, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1.12, 1]}>
                <circleGeometry args={[0.34, seg]} />
                <meshStandardMaterial color="#0a0908" roughness={0.98} />
              </mesh>
            </group>
          ))}

          {/* One cable, hanging off the left cup. It is also the only thing that
              tells the two profiles apart when you spin past 180. */}
          <mesh geometry={cable}>
            <meshStandardMaterial color="#1c1a17" roughness={0.82} metalness={0.05} />
          </mesh>
          <mesh position={[-CUP_X, -0.56, 0]}>
            <cylinderGeometry args={[0.055, 0.05, 0.14, 16]} />
            <meshStandardMaterial {...metal} />
          </mesh>
        </group>
      </group>
    </>
  )
}
