// Assert the type, the label and the 3D plate all report the same dish after
// each swipe. This is the thing that kept drifting.
import { chromium } from 'playwright'
const b = await chromium.launch()
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
})
await p.goto('http://localhost:5173/five-webs/#/restaurant', { waitUntil: 'networkidle' })
await p.waitForTimeout(2000)
const total = await p.evaluate(() => document.body.scrollHeight - innerHeight)
await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(total * 0.3))
await p.waitForTimeout(1200)

let bad = 0
for (let n = 0; n < 5; n++) {
  await p.mouse.move(330, 640)
  await p.mouse.down()
  for (let i = 1; i <= 10; i++) {
    await p.mouse.move(330 - i * 24, 640)
    await p.waitForTimeout(16)
  }
  await p.mouse.up()
  await p.waitForTimeout(1400)

  const r = await p.evaluate(() => {
    const label = document.querySelector('.sticky p')?.textContent?.trim() ?? ''
    // which card is actually centred in the viewport
    const cards = [...document.querySelectorAll('.sticky h2')]
    const mid = innerWidth / 2
    let best = -1
    let bestD = 1e9
    cards.forEach((c, k) => {
      const r = c.getBoundingClientRect()
      const d = Math.abs((r.left + r.right) / 2 - mid)
      if (d < bestD) {
        bestD = d
        best = k
      }
    })
    return { label, card: best, title: cards[best]?.textContent?.trim() }
  })
  const labelNum = Number((r.label.match(/(\d\d)\s+of/i) ?? [])[1])
  const ok = labelNum === r.card + 1
  if (!ok) bad++
  console.log(`swipe ${n + 1}: label "${r.label}" | card ${r.card} "${r.title}" | ${ok ? 'match' : 'DRIFT'}`)
  await p.screenshot({ path: `shots/deck-${n + 1}.png` })
}
console.log(bad === 0 ? 'PASS: no drift over 5 swipes' : `FAIL: ${bad} drifted`)
await b.close()
