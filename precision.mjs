// Reproduce the restaurant wall under mediump, which is what most mobile GPUs
// give a fragment shader that does not ask for highp.
import { chromium } from 'playwright'
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 390, height: 844 } })
await p.goto('about:blank')
console.log(
  JSON.stringify(
    await p.evaluate(() => {
      const c = document.createElement('canvas')
      const gl = c.getContext('webgl')
      if (!gl) return { webgl: false }
      const fmt = (t) => {
        const f = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, t)
        return f ? { rangeMin: f.rangeMin, rangeMax: f.rangeMax, precision: f.precision } : null
      }
      // what a mediump float can actually hold, and what the old hash needed
      const mediump = fmt(gl.MEDIUM_FLOAT)
      const highp = fmt(gl.HIGH_FLOAT)
      // sin(dot(p,vec2(127.1,311.7))) * 43758.5453 needs ~17 bits of mantissa
      // just to keep the fractional part meaningful
      return { mediump, highp, needBits: Math.ceil(Math.log2(43758.5453)) }
    }),
  ),
)
await b.close()
