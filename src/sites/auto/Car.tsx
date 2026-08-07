import * as THREE from 'three'

const W = 1.94
const HALF = W / 2
const NOSE = -2.42
const TAIL = 2.46
const ROOF = 1.385
const SHOULDER = 0.84

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/**
 * Side profile. Long bonnet, cab rearward, raked screen, short boot. The wheel
 * arches are cut into the outline itself rather than booleaned out later, which
 * is both cheaper and the reason the wheels sit properly inside them.
 */
export function bodyShape() {
  const s = new THREE.Shape()
  s.moveTo(NOSE, 0.4)
  s.quadraticCurveTo(-2.46, 0.56, -2.3, 0.625)
  s.quadraticCurveTo(-1.9, 0.7, -1.35, 0.755)
  s.quadraticCurveTo(-0.85, 0.79, -0.52, 0.845)
  s.quadraticCurveTo(-0.14, 1.02, 0.18, 1.3)
  s.quadraticCurveTo(0.3, 1.375, 0.55, ROOF)
  s.lineTo(0.92, 1.375)
  s.quadraticCurveTo(1.34, 1.33, 1.8, 0.99)
  s.quadraticCurveTo(2.1, 0.8, 2.3, 0.755)
  s.quadraticCurveTo(TAIL, 0.73, TAIL, 0.56)
  s.lineTo(2.44, 0.26)
  s.quadraticCurveTo(2.42, 0.12, 2.24, 0.115)
  s.lineTo(1.92, 0.115)
  s.absarc(1.4, 0.115, 0.52, 0, Math.PI, false)
  s.lineTo(0.6, 0.115)
  s.quadraticCurveTo(0, 0.055, -0.6, 0.115)
  s.lineTo(-0.96, 0.115)
  s.absarc(-1.48, 0.115, 0.52, 0, Math.PI, false)
  s.lineTo(-2.06, 0.115)
  s.quadraticCurveTo(-2.34, 0.115, NOSE, 0.28)
  s.closePath()
  return s
}

/** Daylight opening: the glass reads as a separate, darker, glossier volume. */
export function glassShape() {
  const s = new THREE.Shape()
  s.moveTo(-0.42, 0.9)
  s.quadraticCurveTo(-0.08, 1.06, 0.22, 1.28)
  s.lineTo(0.9, 1.275)
  s.quadraticCurveTo(1.28, 1.24, 1.66, 0.99)
  s.lineTo(1.3, 0.95)
  s.quadraticCurveTo(0.4, 0.9, -0.42, 0.9)
  s.closePath()
  return s
}

/**
 * The part that stops it looking like a doorstop.
 *
 * An extrusion is a constant width, and no car has ever been one. This squeezes
 * the extruded solid in Z as a function of where the vertex sits: the plan
 * narrows toward the nose and tail, the greenhouse tumbles in above the
 * shoulder, the sill tucks under, and a shallow crease runs along the shoulder
 * line so there is a highlight to catch. Normals are rebuilt afterwards or the
 * shading keeps describing the shape it used to be.
 */
export function sculpt(geo: THREE.BufferGeometry) {
  const pos = geo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)

    const t = (x - NOSE) / (TAIL - NOSE)
    const plan = 0.6 + 0.4 * Math.min(smooth(0, 0.2, t), 1 - smooth(0.78, 1, t))

    const tumble = y <= SHOULDER ? 1 : 1 - 0.44 * smooth(0, 1, (y - SHOULDER) / (ROOF - SHOULDER))

    const tuck = y < 0.26 ? 0.9 + 0.1 * (y / 0.26) : 1

    const crease = 1 + 0.032 * Math.exp(-Math.pow((y - 0.7) / 0.055, 2))

    pos.setZ(i, z * plan * tumble * tuck * crease)
  }
  pos.needsUpdate = true
  geo.computeVertexNormals()
  return geo
}

export function bodyGeo(width = W, curve = 0.09) {
  const g = new THREE.ExtrudeGeometry(bodyShape(), {
    depth: width - curve * 2,
    bevelEnabled: true,
    bevelThickness: curve,
    bevelSize: curve,
    bevelSegments: 6,
    curveSegments: 22,
  })
  g.translate(0, 0, -(width - curve * 2) / 2)
  return sculpt(g)
}

export function glassGeo(width = W + 0.018) {
  const g = new THREE.ExtrudeGeometry(glassShape(), {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 16,
  })
  g.translate(0, 0, -width / 2)
  return sculpt(g)
}

/** Lamp lenses, mirrors, splitters: the small hard parts that stop a shape from
 *  reading as a soap bar. */
export function roundedPlate(w: number, h: number, r: number, depth: number) {
  const s = new THREE.Shape()
  s.moveTo(-w / 2 + r, -h / 2)
  s.lineTo(w / 2 - r, -h / 2)
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r)
  s.lineTo(w / 2, h / 2 - r)
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2)
  s.lineTo(-w / 2 + r, h / 2)
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
  s.lineTo(-w / 2, -h / 2 + r)
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 8,
  })
  g.computeVertexNormals()
  return g
}

/** Half width of the body at a given station, so trim can be placed on the
 *  surface instead of hovering next to it. */
export function halfWidthAt(x: number, y: number) {
  const t = (x - NOSE) / (TAIL - NOSE)
  const plan = 0.6 + 0.4 * Math.min(smooth(0, 0.2, t), 1 - smooth(0.78, 1, t))
  const tumble = y <= SHOULDER ? 1 : 1 - 0.44 * smooth(0, 1, (y - SHOULDER) / (ROOF - SHOULDER))
  return HALF * plan * tumble
}

/**
 * Tyre as a lathe, not a torus.
 *
 * A torus is a doughnut: circular in section, so it has a visible hole and no
 * flat tread. A tyre is a flat band across the tread, a shoulder radius, then a
 * near-vertical sidewall dropping to the bead. Revolved around Y here and
 * rotated onto the Z axis by the caller.
 */
export function tyreGeo(seg: number) {
  const p: THREE.Vector2[] = [
    new THREE.Vector2(0.352, -0.108),
    new THREE.Vector2(0.404, -0.112),
    new THREE.Vector2(0.452, -0.108),
    new THREE.Vector2(0.487, -0.09),
    new THREE.Vector2(0.502, -0.058),
    new THREE.Vector2(0.506, -0.02),
    new THREE.Vector2(0.506, 0.02),
    new THREE.Vector2(0.502, 0.058),
    new THREE.Vector2(0.487, 0.09),
    new THREE.Vector2(0.452, 0.108),
    new THREE.Vector2(0.404, 0.112),
    new THREE.Vector2(0.352, 0.108),
  ]
  const g = new THREE.LatheGeometry(p, seg)
  g.rotateX(Math.PI / 2)
  g.computeVertexNormals()
  return g
}

/** Wheel face: dished centre, five spokes, a proper outer lip. */
export function rimGeo(seg: number) {
  const p: THREE.Vector2[] = [
    new THREE.Vector2(0.09, 0.06),
    new THREE.Vector2(0.2, 0.05),
    new THREE.Vector2(0.29, 0.028),
    new THREE.Vector2(0.345, -0.005),
    new THREE.Vector2(0.372, -0.03),
    new THREE.Vector2(0.378, -0.062),
    new THREE.Vector2(0.372, -0.09),
    new THREE.Vector2(0.352, -0.1),
  ]
  const g = new THREE.LatheGeometry(p, seg)
  g.rotateX(Math.PI / 2)
  g.computeVertexNormals()
  return g
}

export const CAR = { W, HALF, NOSE, TAIL, ROOF, AXLE_F: -1.48, AXLE_R: 1.4, WHEEL_R: 0.52 }
