import { chromium } from 'playwright'
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await p.goto(process.argv[2], { waitUntil: 'networkidle' })
await p.waitForTimeout(1500)
const total = await p.evaluate(() => document.body.scrollHeight - innerHeight)
await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(total * 0.99))
await p.waitForTimeout(1200)
await p.screenshot({ path: 'shots/bag-0-idle.png' })

// mid-drag
const box = await p.locator('[data-buybar] button[aria-label^="Add to bag"]').boundingBox()
await p.mouse.move(box.x + 26, box.y + 26)
await p.mouse.down()
for (let i = 1; i <= 8; i++) {
  await p.mouse.move(box.x + 26 + i * 18, box.y + 26)
  await p.waitForTimeout(30)
}
await p.screenshot({ path: 'shots/bag-1-dragging.png' })
await p.mouse.up()
await p.waitForTimeout(900)
await p.screenshot({ path: 'shots/bag-2-added.png' })
console.log('bag count:', await p.locator('header span span').last().textContent())
await b.close()
