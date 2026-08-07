// dev-only capture harness: faces + scroll stations at phone widths
import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://localhost:5173/five-webs/#/commerce'
const prefix = process.argv[3] ?? 'shot'
const width = Number(process.argv[4] ?? 390)
const height = Number(process.argv[5] ?? 844)

const browser = await chromium.launch()
const page = await browser.newPage({
  viewport: { width, height },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
})
await page.goto(url, { waitUntil: 'networkidle' })
await page.waitForTimeout(1800)

async function shot(name) {
  await page.screenshot({ path: `shots/${prefix}-${name}.png` })
}

async function spin(steps) {
  await page.evaluate(async (n) => {
    const pad = document.querySelector('div[style*="pan-y"]')
    if (!pad) return
    pad.setPointerCapture = () => {}
    pad.releasePointerCapture = () => {}
    const mk = (t, x) =>
      new PointerEvent(t, { pointerId: 1, clientX: x, clientY: 300, bubbles: true, isPrimary: true })
    pad.dispatchEvent(mk('pointerdown', 320))
    for (let i = 1; i <= n; i++) pad.dispatchEvent(mk('pointermove', 320 - i * 12))
    pad.dispatchEvent(mk('pointerup', 320 - n * 12))
  }, steps)
  await page.waitForTimeout(2400)
}

await shot('00-hero')
await spin(6)
await shot('01-face1')
await spin(6)
await shot('02-face2')
await spin(6)
await shot('03-face3')

const total = await page.evaluate(() => document.body.scrollHeight - innerHeight)
for (const [i, f] of [0.18, 0.36, 0.55, 0.72, 0.9, 1].entries()) {
  await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(total * f))
  await page.waitForTimeout(900)
  await shot(`s${i + 4}-scroll-${Math.round(f * 100)}`)
}

const overflow = await page.evaluate(() => ({
  docW: document.documentElement.scrollWidth,
  winW: innerWidth,
}))
console.log('overflow check', overflow)

await browser.close()
