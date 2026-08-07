import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { FINISHES } from './finishes'
import { perfTier, prefersReducedMotion } from '../../lib/device'

/** Metallic flake: a normal map of tiny randomly tilted facets. Without it a
 *  metallic paint is just a shiny colour, and the difference is the whole
 *  reason anyone pays for four coats. */
function flakeNormal(size = 256) {
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const a = Math.random() * Math.PI * 2
    const r = Math.pow(Math.random(), 2.2) * 0.9
    const nx = Math.cos(a) * r
    const ny = Math.sin(a) * r
    const nz = Math.sqrt(Math.max(0.02, 1 - nx * nx - ny * ny))
    data[i * 4] = Math.round((nx * 0.5 + 0.5) * 255)
    data[i * 4 + 1] = Math.round((ny * 0.5 + 0.5) * 255)
    data[i * 4 + 2] = Math.round((nz * 0.5 + 0.5) * 255)
    data[i * 4 + 3] = 255
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(26, 26)
  tex.needsUpdate = true
  return tex
}

function spokeGeo() {
  const s = new THREE.Shape()
  s.moveTo(0.19, -0.15)
  s.lineTo(0.9, -0.085)
  s.quadraticCurveTo(0.98, 0, 0.9, 0.085)
  s.lineTo(0.19, 0.15)
  s.quadraticCurveTo(0.12, 0, 0.19, -0.15)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 8,
  })
  g.computeVertexNormals()
  return g
}

export default function Wheel({
  deck,
  progress,
  spin,
}: {
  deck: { i: number; t: number }
  progress: { p: number }
  spin: { angle: number; vel: number }
}) {
  const tier = perfTier()
  const reduced = prefersReducedMotion()
  const { camera } = useThree()
  const root = useRef<THREE.Group>(null)
  const rimLight = useRef<THREE.Mesh>(null)
  const camTarget = useRef(new THREE.Vector3())

  const seg = tier === 'low' ? 20 : tier === 'mid' ? 32 : 48
  const spoke = useMemo(() => spokeGeo(), [])
  const flake = useMemo(() => flakeNormal(tier === 'low' ? 128 : 256), [tier])
  const paint = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        normalMap: flake,
        envMapIntensity: 1.7,
        normalScale: new THREE.Vector2(0.3, 0.3),
      }),
    [flake],
  )
  const treadCount = tier === 'low' ? 24 : 44
  const tread = useRef<THREE.InstancedMesh>(null)
  const lugs = useRef<THREE.InstancedMesh>(null)

  const a = useMemo(() => new THREE.Color(), [])
  const b = useMemo(() => new THREE.Color(), [])
  const accent = useMemo(() => new THREE.Color(), [])

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    if (tread.current) {
      for (let i = 0; i < treadCount; i++) {
        const ang = (i / treadCount) * Math.PI * 2
        m.compose(
          new THREE.Vector3(Math.cos(ang) * 1.635, Math.sin(ang) * 1.635, 0),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, ang)),
          new THREE.Vector3(1, 1, 1),
        )
        tread.current.setMatrixAt(i, m)
      }
      tread.current.instanceMatrix.needsUpdate = true
    }
    if (lugs.current) {
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 + 0.3
        m.compose(
          new THREE.Vector3(Math.cos(ang) * 0.36, Math.sin(ang) * 0.36, 0.24),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)),
          new THREE.Vector3(1, 1, 1),
        )
        lugs.current.setMatrixAt(i, m)
      }
      lugs.current.instanceMatrix.needsUpdate = true
    }
  }, [treadCount])

  // p, x, y, z, lookY
  // A wheel is a wide circle and a phone is a narrow rectangle, so the whole
  // path is set by what it takes to keep the rim inside the frame.
  const CAM: [number, number, number, number, number][] = [
    [0.0, 0.0, 0.1, 12.6, 0.0],
    [0.26, 3.4, 1.1, 9.2, 0.0],
    [0.5, 7.6, 1.3, 5.6, 0.0],
    [0.74, 3.0, -2.2, -7.4, 0.0],
    [1.0, -3.4, 0.8, 10.6, 0.0],
  ]

  useFrame((_, dt) => {
    const i = Math.max(0, Math.min(FINISHES.length - 1, deck.i))
    const j = Math.max(0, Math.min(FINISHES.length - 1, deck.i + (deck.t >= 0 ? 1 : -1)))
    const k = Math.min(1, Math.abs(deck.t))
    const f = FINISHES[i]
    const g = FINISHES[j]
    const mix = (x: number, y: number) => x + (y - x) * k

    a.setRGB(...f.color).lerp(b.setRGB(...g.color), k)
    paint.color.copy(a)
    paint.metalness = mix(f.metalness, g.metalness)
    paint.roughness = mix(f.roughness, g.roughness)
    paint.clearcoat = mix(f.clearcoat, g.clearcoat)
    paint.clearcoatRoughness = mix(f.clearcoatRoughness, g.clearcoatRoughness)
    const fl = mix(f.flake, g.flake)
    paint.normalScale.set(fl * 0.55, fl * 0.55)
    if (rimLight.current) {
      accent.set(f.accent).lerp(b.set(g.accent), k)
      ;(rimLight.current.material as THREE.MeshBasicMaterial).color.copy(accent)
    }

    // the wheel only turns because you turned it
    if (!reduced) {
      spin.vel *= Math.pow(0.22, Math.min(dt, 0.05))
      spin.angle += spin.vel * Math.min(dt, 0.05)
    }
    if (root.current) root.current.rotation.z = spin.angle

    if (reduced) {
      camera.position.set(3.2, 1.0, 10.4)
      camera.lookAt(0, 0, 0)
      return
    }
    const p = progress.p
    let n = 0
    while (n < CAM.length - 2 && p > CAM[n + 1][0]) n++
    const s0 = CAM[n]
    const s1 = CAM[n + 1]
    const t = THREE.MathUtils.clamp((p - s0[0]) / (s1[0] - s0[0]), 0, 1)
    const e = t * t * (3 - 2 * t)
    camTarget.current.set(
      THREE.MathUtils.lerp(s0[1], s1[1], e),
      THREE.MathUtils.lerp(s0[2], s1[2], e),
      THREE.MathUtils.lerp(s0[3], s1[3], e),
    )
    camera.position.lerp(camTarget.current, 1 - Math.pow(0.0018, dt))
    camera.lookAt(0, 0, 0)
  })

  return (
    <>
      <ambientLight intensity={0.16} />
      <directionalLight position={[-4, 5, 6]} intensity={1.4} color="#ffffff" />
      <directionalLight position={[5, -2, 3]} intensity={0.5} color="#93a6bb" />

      {/* a studio, built out of light shapes: two strips for the clearcoat to
          stretch, one broad box above, one warm bounce below */}
      <Environment resolution={tier === 'low' ? 128 : 256} frames={1}>
        <Lightformer form="rect" intensity={7} position={[0, 5, 3]} scale={[10, 1.6, 1]} rotation={[-0.5, 0, 0]} color="#ffffff" />
        <Lightformer form="rect" intensity={5} position={[-4.5, 1.2, 3.4]} scale={[0.35, 8, 1]} rotation={[0, -0.6, 0]} color="#ffffff" />
        <Lightformer form="rect" intensity={5} position={[4.5, 0.4, 3.4]} scale={[0.35, 8, 1]} rotation={[0, 0.6, 0]} color="#e8eef5" />
        <Lightformer form="rect" intensity={2.4} position={[0, -4, 2]} scale={[8, 3, 1]} rotation={[1.3, 0, 0]} color="#6d6257" />
        <Lightformer form="circle" intensity={3} position={[2.5, 3, -4]} scale={3} color="#aebdcc" />
      </Environment>

      <group ref={root} scale={0.86}>
        {/* tyre: low profile, because the whole point is how much wheel you see */}
        <mesh>
          <torusGeometry args={[1.46, 0.24, tier === 'low' ? 10 : 16, seg]} />
          <meshStandardMaterial color="#0e0e0f" roughness={0.94} metalness={0.02} />
        </mesh>
        <instancedMesh ref={tread} args={[undefined, undefined, treadCount]} frustumCulled={false}>
          <boxGeometry args={[0.1, 0.055, 0.4]} />
          <meshStandardMaterial color="#121213" roughness={0.98} />
        </instancedMesh>

        {/* barrel behind the face */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.2, 1.2, 0.46, seg, 1, true]} />
          <meshStandardMaterial color="#3a3c3f" roughness={0.55} metalness={0.7} side={THREE.DoubleSide} />
        </mesh>

        {/* painted face: lip, spokes and hub are literally one material, so a
            finish change lands on every painted surface at the same instant */}
        <group position={[0, 0, 0.05]} scale={1.22}>
          <mesh material={paint}>
            <torusGeometry args={[1.0, 0.062, 12, seg]} />
          </mesh>
          {Array.from({ length: 5 }, (_, i) => (
            <mesh
              key={i}
              geometry={spoke}
              material={paint}
              rotation={[0, 0, (i / 5) * Math.PI * 2]}
              position={[0, 0, -0.02]}
            />
          ))}
          <mesh position={[0, 0, 0.12]}>
            <cylinderGeometry args={[0.26, 0.26, 0.1, seg]} />
            <meshStandardMaterial color="#26282b" roughness={0.4} metalness={0.9} />
          </mesh>
          <mesh ref={rimLight} position={[0, 0, 0.175]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.19, 0.016, 8, 28]} />
            <meshBasicMaterial />
          </mesh>
          <instancedMesh ref={lugs} args={[undefined, undefined, 5]} frustumCulled={false}>
            <cylinderGeometry args={[0.055, 0.055, 0.07, 6]} />
            <meshStandardMaterial color="#5b5e62" metalness={1} roughness={0.28} />
          </instancedMesh>
        </group>
      </group>
    </>
  )
}
