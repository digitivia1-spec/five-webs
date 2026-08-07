// Generate throwaway JPEGs, confirm the site switches to the photo path, then
// delete them. Proves the pipeline without shipping fake food.
import { chromium } from 'playwright'
import { mkdirSync, rmSync } from 'node:fs'

const TONES = ['#c98a44', '#7c8b56', '#e0a93f', '#a8442a', '#d76f8d', '#e8dcc0']
mkdirSync('public/food', { recursive: true })

const b = await chromium.launch()
const gen = await b.newPage({ viewport: { width: 900, height: 900 } })
for (let i = 0; i < 6; i++) {
  await gen.setContent(
    `<body style="margin:0"><div style="width:900px;height:900px;background:
     radial-gradient(circle at 42% 38%, ${TONES[i]}, #1a1008 78%)"></div></body>`,
  )
  await gen.screenshot({ path: `public/food/0${i + 1}.jpg`, type: 'jpeg', quality: 82 })
}
await gen.close()

const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await p.goto('http://localhost:5173/five-webs/#/restaurant', { waitUntil: 'networkidle' })
await p.waitForTimeout(2500)
const total = await p.evaluate(() => document.body.scrollHeight - innerHeight)
await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(total * 0.3))
await p.waitForTimeout(1200)
console.log(
  JSON.stringify(
    await p.evaluate(() => ({
      imgs: document.querySelectorAll('img').length,
      loaded: [...document.querySelectorAll('img')].filter((i) => i.naturalWidth > 0).length,
      canvas: document.querySelectorAll('canvas').length,
    })),
  ),
)
await p.screenshot({ path: 'shots/photo-mode.png' })
await p.close()
await b.close()

rmSync('public/food/01.jpg')
for (let i = 2; i <= 6; i++) rmSync(`public/food/0${i}.jpg`)
console.log('placeholders removed')
