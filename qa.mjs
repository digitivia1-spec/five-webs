import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://localhost:5173/five-webs/#/commerce'
const tag = process.argv[3] ?? 'qa'
const b = await chromium.launch()

for (const [w, h] of [
  [360, 800],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1280, 800],
]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, isMobile: w < 768, hasTouch: w < 768 })
  await p.goto(url, { waitUntil: 'networkidle' })
  await p.waitForTimeout(1500)
  const total = await p.evaluate(() => document.body.scrollHeight - innerHeight)
  await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(total * 0.97))
  await p.waitForTimeout(1000)
  await p.screenshot({ path: `shots/${tag}-${w}-end.png` })
  const o = await p.evaluate(() => {
    const wide = [...document.querySelectorAll('*')]
      .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
      .slice(0, 5)
      .map((e) => e.tagName + '.' + (e.className?.toString?.().slice(0, 40) ?? ''))
    return { docW: document.documentElement.scrollWidth, winW: innerWidth, wide }
  })
  console.log(w, JSON.stringify(o))
  await p.close()
}

// reduced motion
const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
await p.goto(url, { waitUntil: 'networkidle' })
await p.waitForTimeout(2000)
await p.screenshot({ path: `shots/${tag}-reduced.png` })
await p.close()

await b.close()
