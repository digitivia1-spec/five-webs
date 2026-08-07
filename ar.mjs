import { chromium } from 'playwright'
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await p.goto('http://localhost:5173/five-webs/#/clinic', { waitUntil: 'networkidle' })
await p.waitForTimeout(1600)
await p.getByRole('button', { name: 'ar' }).click()
await p.waitForTimeout(1200)
await p.screenshot({ path: 'shots/cl-ar-00.png' })
const total = await p.evaluate(() => document.body.scrollHeight - innerHeight)
await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), total)
await p.waitForTimeout(1200)
await p.screenshot({ path: 'shots/cl-ar-book.png' })
console.log(JSON.stringify(await p.evaluate(() => ({
  dir: document.querySelector('[dir]')?.getAttribute('dir'),
  docW: document.documentElement.scrollWidth,
  winW: innerWidth,
}))))
// hold to confirm
const btn = p.locator('button[aria-label]').last()
const box = await btn.boundingBox()
await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
await p.mouse.down()
await p.waitForTimeout(600)
await p.screenshot({ path: 'shots/cl-ar-holding.png' })
await p.waitForTimeout(900)
await p.mouse.up()
await p.waitForTimeout(600)
await p.screenshot({ path: 'shots/cl-ar-booked.png' })
await b.close()
