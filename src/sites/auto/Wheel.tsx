import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { FINISHES } from './finishes'
import { CAR, bodyGeo, glassGeo, halfWidthAt, rimGeo, roundedPlate, tyreGeo } from './Car'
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
  tex.repeat.set(30, 30)
  tex.needsUpdate = true
  return tex
}

/** One spoke, in wheel units: hub end at 0.1, rim end at 0.35. */
function spokeGeo() {
  const s = new THREE.Shape()
  s.moveTo(0.1, -0.072)
  s.quadraticCurveTo(0.22, -0.052, 0.34, -0.044)
  s.quadraticCurveTo(0.368, 0, 0.34, 0.044)
  s.quadraticCurveTo(0.22, 0.052, 0.1, 0.072)
  s.quadraticCurveTo(0.06, 0, 0.1, -0.072)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 10,
  })
  g.translate(0, 0, -0.0275)
  g.computeVertexNormals()
  return g
}

export default function Scene({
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
  const wheels = useRef<THREE.Group>(null)
  const rimLight = useRef<THREE.Mesh>(null)
  const tail = useRef<THREE.Mesh>(null)
  const camTarget = useRef(new THREE.Vector3())
  const look = useRef(new THREE.Vector3(0, 0.6, 0))
  const lookTarget = useRef(new THREE.Vector3(0, 0.6, 0))

  const seg = tier === 'low' ? 18 : tier === 'mid' ? 28 : 44
  const spoke = useMemo(() => spokeGeo(), [])
  const tyre = useMemo(() => tyreGeo(seg), [seg])
  const rim = useMemo(() => rimGeo(seg), [seg])
  // render-scope finish index for the parts that are a flat colour rather than
  // the interpolated paint (caliper, hub ring). The parent re-renders on commit.
  const fi = Math.max(0, Math.min(FINISHES.length - 1, deck.i))
  const flake = useMemo(() => flakeNormal(tier === 'low' ? 128 : 256), [tier])
  const body = useMemo(() => bodyGeo(), [])
  const glass = useMemo(() => glassGeo(), [])
  const lamp = useMemo(() => roundedPlate(0.52, 0.17, 0.07, 0.1), [])
  const rear = useMemo(() => roundedPlate(0.62, 0.13, 0.055, 0.09), [])

  const paint = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        normalMap: flake,
        envMapIntensity: 1.55,
        normalScale: new THREE.Vector2(0.3, 0.3),
      }),
    [flake],
  )

  /** The car is context, not the product. It wears one fixed graphite so the
   *  wheel finish is the only thing changing when you swipe. */
  const bodyPaint = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        // mid silver, not graphite: a dark car in a dark studio hides every
        // surface the sculpt just spent its time on
        color: new THREE.Color('#7d858d'),
        metalness: 0.84,
        roughness: 0.21,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        // a whisper of flake. At wheel strength on a whole flank it reads as
        // glitter rather than paint
        normalMap: flake,
        normalScale: new THREE.Vector2(0.07, 0.07),
        envMapIntensity: 1.55,
      }),
    [flake],
  )

  const a = useMemo(() => new THREE.Color(), [])
  const b = useMemo(() => new THREE.Color(), [])
  const accent = useMemo(() => new THREE.Color(), [])

  const lugs = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    if (!lugs.current) return
    const m = new THREE.Matrix4()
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
  }, [])

  // p, camX, camY, camZ, lookX, lookY, lookZ
  // The product is the wheel, so the wheel is the subject and the car is what
  // it is bolted to. Only the first station shows the whole vehicle, and it
  // shows it from far enough away to be a silhouette rather than a study.
  const CAM: [number, number, number, number, number, number, number][] = [
    [0.0, -9.8, 2.35, 9.6, 0.05, -0.25, 0],
    [0.2, -3.05, 0.62, 2.95, -1.48, 0.5, 0.95],
    [0.4, -1.05, 0.52, 2.55, -1.48, 0.5, 0.95],
    [0.58, 4.85, 0.62, 3.15, 3.55, 0.53, 1.5],
    [0.76, 2.15, 1.05, 3.55, 1.4, 0.52, 0.95],
    [1.0, -7.6, 1.85, 8.2, -0.3, 0.35, 0],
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
    paint.normalScale.set(fl * 0.5, fl * 0.5)

    accent.set(f.accent).lerp(b.set(g.accent), k)
    if (rimLight.current) (rimLight.current.material as THREE.MeshBasicMaterial).color.copy(accent)
    if (tail.current) (tail.current.material as THREE.MeshBasicMaterial).color.copy(accent)

    // the wheels only turn because you turned them
    if (!reduced) {
      spin.vel *= Math.pow(0.22, Math.min(dt, 0.05))
      spin.angle += spin.vel * Math.min(dt, 0.05)
    }
    if (wheels.current) {
      for (const w of wheels.current.children) w.rotation.z = spin.angle
    }

    if (reduced) {
      camera.position.set(-9.8, 2.35, 9.6)
      camera.lookAt(0.05, -0.25, 0)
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
    lookTarget.current.set(
      THREE.MathUtils.lerp(s0[4], s1[4], e),
      THREE.MathUtils.lerp(s0[5], s1[5], e),
      THREE.MathUtils.lerp(s0[6], s1[6], e),
    )
    camera.position.lerp(camTarget.current, 1 - Math.pow(0.0018, dt))
    look.current.lerp(lookTarget.current, 1 - Math.pow(0.0018, dt))
    camera.lookAt(look.current)
  })

  /**
   * A wheel you cannot see through. The old one was a torus with an open-ended
   * cylinder behind it, so between the spokes you looked straight out at the
   * background: the single thing that made it read as a toy. Now there is a
   * barrel, a solid well, a brake disc and a caliper back there, which is what
   * is actually behind a spoke on a car.
   */
  const Wheel = ({ x, z }: { x: number; z: number }) => (
    <group position={[x, CAR.WHEEL_R, z]} rotation={[0, z > 0 ? 0 : Math.PI, 0]}>
      <mesh geometry={tyre}>
        <meshStandardMaterial color="#0d0d0e" roughness={0.96} metalness={0.02} />
      </mesh>
      {/* barrel, closed at the back */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.03]}>
        <cylinderGeometry args={[0.352, 0.352, 0.19, seg, 1, true]} />
        <meshStandardMaterial color="#2b2d30" roughness={0.62} metalness={0.6} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 0, -0.125]} rotation={[0, 0, 0]}>
        <circleGeometry args={[0.352, seg]} />
        <meshStandardMaterial color="#141618" roughness={0.85} />
      </mesh>
      {/* brake disc and caliper, seen between the spokes */}
      <mesh position={[0, 0, -0.055]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.245, 0.245, 0.022, seg]} />
        <meshStandardMaterial color="#7e838a" roughness={0.42} metalness={0.85} />
      </mesh>
      <mesh position={[0, 0, -0.056]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.03, seg]} />
        <meshStandardMaterial color="#2a2c2f" roughness={0.6} metalness={0.7} />
      </mesh>
      <mesh position={[-0.2, 0.13, -0.055]} rotation={[0, 0, 0.6]}>
        <boxGeometry args={[0.075, 0.14, 0.085]} />
        <meshStandardMaterial color={FINISHES[fi].accent} roughness={0.45} metalness={0.5} />
      </mesh>

      {/* the face: lip, five spokes, hub */}
      <mesh geometry={rim} material={paint} />
      {Array.from({ length: 5 }, (_, k) => (
        <mesh
          key={k}
          geometry={spoke}
          material={paint}
          rotation={[0, 0, (k / 5) * Math.PI * 2 + 0.31]}
          position={[0, 0, 0.012]}
        />
      ))}
      <mesh position={[0, 0, 0.055]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.088, 0.082, 0.03, seg]} />
        <meshStandardMaterial color="#24262a" roughness={0.35} metalness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.071]}>
        <ringGeometry args={[0.03, 0.045, 20]} />
        <meshBasicMaterial color={FINISHES[fi].accent} />
      </mesh>
      {/* lug bolts */}
      {Array.from({ length: 5 }, (_, k) => {
        const a = (k / 5) * Math.PI * 2
        return (
          <mesh
            key={k}
            position={[Math.cos(a) * 0.135, Math.sin(a) * 0.135, 0.05]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.019, 0.019, 0.024, 6]} />
            <meshStandardMaterial color="#585c61" roughness={0.3} metalness={1} />
          </mesh>
        )
      })}
    </group>
  )

  return (
    <>
      <ambientLight intensity={0.18} />
      <directionalLight position={[-5, 6, 7]} intensity={1.5} color="#ffffff" />
      <directionalLight position={[6, 2, -4]} intensity={0.55} color="#93a6bb" />

      {/* A car studio, not a product studio. Long horizontal strips running
          parallel to the car are what draw the single unbroken highlight down a
          flank; vertical strips give you spots, which is what a cheap render
          looks like. The dark gap between the upper and lower strip is the
          horizon line you see reflected in the doors. */}
      <Environment resolution={tier === 'low' ? 128 : tier === 'mid' ? 256 : 512} frames={1}>
        <Lightformer form="rect" intensity={9} position={[0, 7, 1]} scale={[22, 2.4, 1]} rotation={[-Math.PI / 2, 0, 0]} color="#ffffff" />
        <Lightformer form="rect" intensity={6.5} position={[0, 3.4, 7]} scale={[22, 1.1, 1]} rotation={[0, 0, 0]} color="#ffffff" />
        <Lightformer form="rect" intensity={4} position={[0, 1.15, 8]} scale={[22, 0.5, 1]} rotation={[0, 0, 0]} color="#dfe8f2" />
        <Lightformer form="rect" intensity={5} position={[0, 3.0, -7]} scale={[22, 1.4, 1]} rotation={[0, Math.PI, 0]} color="#c9d6e4" />
        <Lightformer form="rect" intensity={2.2} position={[-9, 1.8, 0]} scale={[10, 3, 1]} rotation={[0, -Math.PI / 2, 0]} color="#f2ece2" />
        <Lightformer form="rect" intensity={2.2} position={[9, 1.8, 0]} scale={[10, 3, 1]} rotation={[0, Math.PI / 2, 0]} color="#e6ecf2" />
        <Lightformer form="rect" intensity={1.5} position={[0, -2, 0]} scale={[16, 16, 1]} rotation={[Math.PI / 2, 0, 0]} color="#5c5a55" />
      </Environment>

      {/* floor and the shadow the car sits in */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]}>
        <circleGeometry args={[30, 48]} />
        <meshStandardMaterial color="#212429" roughness={0.62} metalness={0.22} />
      </mesh>
      {/* the shadow is what makes it weigh something. Continuous, because the
          wheels turn and a frozen shadow reads as a sticker. */}
      {tier !== 'low' && (
        <ContactShadows
          position={[0, 0.006, 0]}
          scale={13}
          opacity={1}
          blur={2.1}
          far={1.6}
          resolution={tier === 'mid' ? 256 : 384}
          color="#000000"
        />
      )}

      <group>
        {/* painted body */}
        <mesh geometry={body} material={bodyPaint} />
        {/* glass */}
        <mesh geometry={glass}>
          <meshPhysicalMaterial
            color="#0a0e11"
            metalness={0.28}
            roughness={0.1}
            clearcoat={1}
            clearcoatRoughness={0.04}
            envMapIntensity={1.35}
          />
        </mesh>
        {/* rocker, splitter and diffuser: everything below the shut line is a
            darker material on a real car, and it is what visually lowers it */}
        <mesh position={[0.16, 0.135, 0]}>
          <boxGeometry args={[2.3, 0.075, halfWidthAt(0.16, 0.135) * 2 + 0.012]} />
          <meshStandardMaterial color="#0f1113" roughness={0.82} />
        </mesh>
        <mesh position={[-2.18, 0.16, 0]}>
          <boxGeometry args={[0.42, 0.06, halfWidthAt(-2.18, 0.16) * 2 + 0.02]} />
          <meshStandardMaterial color="#0d0f11" roughness={0.78} metalness={0.2} />
        </mesh>
        <mesh position={[2.18, 0.2, 0]}>
          <boxGeometry args={[0.4, 0.14, halfWidthAt(2.18, 0.2) * 2 + 0.014]} />
          <meshStandardMaterial color="#0d0f11" roughness={0.86} />
        </mesh>

        {/* shut line down the door */}
        <mesh position={[-0.5, 0.62, 0]}>
          <boxGeometry args={[0.01, 0.66, halfWidthAt(-0.5, 0.62) * 2 + 0.008]} />
          <meshStandardMaterial color="#0b0d0f" roughness={0.9} />
        </mesh>

        {/* headlamps, set into the corner of the nose */}
        {[-1, 1].map((s) => (
          <mesh
            key={s}
            geometry={lamp}
            position={[-2.19, 0.63, s * (halfWidthAt(-2.19, 0.63) - 0.2)]}
            rotation={[0, Math.PI / 2 - s * 0.16, -0.06]}
          >
            <meshPhysicalMaterial
              color="#e8eff7"
              metalness={0.15}
              roughness={0.04}
              clearcoat={1}
              clearcoatRoughness={0.02}
              envMapIntensity={2.6}
            />
          </mesh>
        ))}
        {/* grille */}
        <mesh position={[-2.34, 0.37, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[halfWidthAt(-2.34, 0.37) * 1.5, 0.2]} />
          <meshStandardMaterial color="#090b0c" roughness={0.88} metalness={0.35} />
        </mesh>
        {/* tail bar, in the finish accent, running the full width */}
        <mesh
          ref={tail}
          geometry={rear}
          position={[2.44, 0.58, 0]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[halfWidthAt(2.44, 0.58) * 2.6, 1, 1]}
        >
          <meshBasicMaterial />
        </mesh>
        {/* mirrors, on stalks off the shoulder */}
        {[-1, 1].map((s) => {
          const hw = halfWidthAt(-0.56, 0.9)
          return (
            <group key={s} position={[-0.56, 0.9, s * hw]}>
              <mesh position={[0, 0.02, s * 0.06]}>
                <boxGeometry args={[0.05, 0.035, 0.12]} />
                <meshStandardMaterial color="#15171a" roughness={0.6} metalness={0.5} />
              </mesh>
              <mesh material={bodyPaint} position={[0, 0.06, s * 0.15]} rotation={[0, 0, -0.12]}>
                <boxGeometry args={[0.17, 0.085, 0.075]} />
              </mesh>
              <mesh position={[0.075, 0.06, s * 0.15]}>
                <boxGeometry args={[0.012, 0.06, 0.055]} />
                <meshStandardMaterial color="#0e1012" roughness={0.15} metalness={0.9} />
              </mesh>
            </group>
          )
        })}
        {/* badge, the only place the accent touches the nose */}
        <mesh ref={rimLight} position={[-2.36, 0.53, 0]} rotation={[0, Math.PI / 2, 0]}>
          <ringGeometry args={[0.045, 0.062, 20]} />
          <meshBasicMaterial />
        </mesh>
      </group>

      <group ref={wheels}>
        <Wheel x={CAR.AXLE_F} z={CAR.HALF - 0.02} />
        <Wheel x={CAR.AXLE_R} z={CAR.HALF - 0.02} />
        <Wheel x={CAR.AXLE_F} z={-(CAR.HALF - 0.02)} />
        <Wheel x={CAR.AXLE_R} z={-(CAR.HALF - 0.02)} />
      </group>

      {/* the wheel we sell, leaning against the car it belongs to */}
      <group position={[3.55, 0.53, 1.5]} rotation={[0, -0.62, 0.06]} scale={1.02}>
        <Wheel x={0} z={0} />
      </group>
    </>
  )
}

