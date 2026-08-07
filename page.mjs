// generic capture: hero + N scroll stations at one viewport, plus overflow report
import { chromium } from 'playwright'

const url = process.argv[2]
const tag = process.argv[3]
const w = Number(process.argv[4] ?? 390)
const h = Number(process.argv[5] ?? 844)

const b = await chromium.launch()
const p = await b.newPage({
  viewport: { width: w, height: h },
  deviceScaleFactor: 2,
  isMobile: w < 768,
  hasTouch: w < 768,
})
await p.goto(url, { waitUntil: 'networkidle' })
await p.waitForTimeout(2000)
await p.screenshot({ path: `shots/${tag}-00.png` })

const total = await p.evaluate(() => document.body.scrollHeight - innerHeight)
const stops = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1]
for (const [i, f] of stops.entries()) {
  await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(total * f))
  await p.waitForTimeout(1100)
  await p.screenshot({ path: `shots/${tag}-${String(i + 1).padStart(2, '0')}.png` })
}

console.log(
  JSON.stringify(
    await p.evaluate(() => ({
      docW: document.documentElement.scrollWidth,
      winW: innerWidth,
      wide: [...document.querySelectorAll('*')]
        .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
        .slice(0, 4)
        .map((e) => e.tagName + '.' + String(e.className).slice(0, 40)),
      errors: window.__err ?? [],
    })),
  ),
)
await b.close()
