import { chromium } from 'playwright'
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await p.goto('http://localhost:5173/five-webs/#/restaurant', { waitUntil: 'networkidle' })
await p.waitForTimeout(1800)
const total = await p.evaluate(() => document.body.scrollHeight - innerHeight)
await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(total * 0.32))
await p.waitForTimeout(1200)

for (let n = 1; n <= 3; n++) {
  await p.mouse.move(320, 620)
  await p.mouse.down()
  for (let i = 1; i <= 10; i++) {
    await p.mouse.move(320 - i * 22, 620)
    await p.waitForTimeout(16)
  }
  if (n === 2) await p.screenshot({ path: 'shots/rs-mid-swipe.png' })
  await p.mouse.up()
  await p.waitForTimeout(1000)
  await p.screenshot({ path: `shots/rs-dish-${n}.png` })
}
await b.close()
