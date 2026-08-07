import * as THREE from 'three'

const W = 1.86 // track width of the body
const HALF = W / 2

/**
 * A coupe in side profile, extruded across the car and rounded at the edges.
 * The wheel arches are cut into the outline itself rather than booleaned out
 * later, which is both cheaper and the reason the wheels can sit properly
 * inside them.
 */
export function bodyShape() {
  const s = new THREE.Shape()
  // nose, over the bonnet, up the screen, along the roof, down the back
  s.moveTo(-2.34, 0.42)
  s.quadraticCurveTo(-2.42, 0.58, -2.24, 0.66)
  s.lineTo(-1.55, 0.74)
  s.quadraticCurveTo(-1.05, 0.79, -0.72, 0.84)
  s.quadraticCurveTo(-0.3, 0.9, 0.02, 1.26)
  s.quadraticCurveTo(0.2, 1.42, 0.52, 1.43)
  s.lineTo(0.92, 1.4)
  s.quadraticCurveTo(1.32, 1.34, 1.72, 0.98)
  s.quadraticCurveTo(2.02, 0.72, 2.22, 0.7)
  s.quadraticCurveTo(2.42, 0.68, 2.44, 0.5)
  s.lineTo(2.42, 0.22)
  s.quadraticCurveTo(2.4, 0.1, 2.24, 0.1)
  // rear arch
  s.lineTo(1.92, 0.1)
  s.absarc(1.4, 0.1, 0.52, 0, Math.PI, false)
  s.lineTo(0.62, 0.1)
  // sill
  s.quadraticCurveTo(0, 0.03, -0.62, 0.1)
  // front arch
  s.lineTo(-0.96, 0.1)
  s.absarc(-1.48, 0.1, 0.52, 0, Math.PI, false)
  s.lineTo(-2.06, 0.1)
  s.quadraticCurveTo(-2.32, 0.1, -2.34, 0.28)
  s.closePath()
  return s
}

/** Daylight opening: the glass reads as a separate, darker, glossier volume. */
export function glassShape() {
  const s = new THREE.Shape()
  s.moveTo(-0.58, 0.9)
  s.quadraticCurveTo(-0.24, 0.96, 0.06, 1.24)
  s.lineTo(0.95, 1.24)
  s.quadraticCurveTo(1.28, 1.2, 1.6, 0.95)
  s.lineTo(1.34, 0.92)
  s.quadraticCurveTo(0.4, 0.86, -0.58, 0.9)
  s.closePath()
  return s
}

export function bodyGeo(width = W, curve = 0.085) {
  const g = new THREE.ExtrudeGeometry(bodyShape(), {
    depth: width - curve * 2,
    bevelEnabled: true,
    bevelThickness: curve,
    bevelSize: curve,
    bevelSegments: 5,
    curveSegments: 18,
  })
  g.translate(0, 0, -(width - curve * 2) / 2)
  g.computeVertexNormals()
  return g
}

export function glassGeo(width = W + 0.014) {
  const g = new THREE.ExtrudeGeometry(glassShape(), {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 14,
  })
  g.translate(0, 0, -width / 2)
  g.computeVertexNormals()
  return g
}

/** Lamp lenses, mirrors, sills: the small hard parts that stop a shape from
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
    curveSegments: 6,
  })
  g.computeVertexNormals()
  return g
}

export const CAR = { W, HALF, AXLE_F: -1.48, AXLE_R: 1.4, WHEEL_R: 0.52 }
