// End to end check of the photography path across all five sites: generate
// throwaway JPEGs into every slot, confirm each page switches and still lays
// out, then delete them. Nothing fake ever ships.
import { chromium } from 'playwright'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

const SLOTS = [
  ['food/01.jpg', '#c98a44'], ['food/02.jpg', '#7c8b56'], ['food/03.jpg', '#e0a93f'],
  ['food/04.jpg', '#a8442a'], ['food/05.jpg', '#d76f8d'], ['food/06.jpg', '#e8dcc0'],
  ['car/hero.jpg', '#4a5058'], ['car/detail.jpg', '#6b7178'],
  ['clinic/room.jpg', '#b9c4ab'], ['clinic/care.jpg', '#8fa07f'],
  ['estate/facade.jpg', '#c9c6bd'], ['estate/interior.jpg', '#ddd9cf'],
  ['commerce/desk.jpg', '#5b544b'],
]

const b = await chromium.launch()
const gen = await b.newPage({ viewport: { width: 1200, height: 1200 } })
for (const [f, tone] of SLOTS) {
  mkdirSync(`public/${f.split('/')[0]}`, { recursive: true })
  await gen.setContent(
    `<body style="margin:0"><div style="width:1200px;height:1200px;background:
     radial-gradient(circle at 40% 36%, ${tone}, #14100c 80%)"></div></body>`,
  )
  await gen.screenshot({ path: `public/${f}`, type: 'jpeg', quality: 80 })
}
writeFileSync(
  'public/credits.json',
  JSON.stringify(SLOTS.map(([f]) => ({ file: f, photographer: 'Placeholder', url: '#', source: 'test' })), null, 2),
)
await gen.close()

for (const r of ['commerce', 'clinic', 'estate', 'restaurant', 'automotive']) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errs = []
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 80)))
  await p.goto(`http://localhost:5173/five-webs/#/${r}`, { waitUntil: 'networkidle' })
  await p.waitForTimeout(2200)
  await p.evaluate(async () => {
    const h = document.body.scrollHeight
    for (let y = 0; y < h; y += innerHeight * 0.8) {
      scrollTo({ top: y, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 110))
    }
  })
  await p.waitForTimeout(500)
  const m = await p.evaluate(() => ({
    imgs: document.querySelectorAll('img').length,
    broken: [...document.querySelectorAll('img')].filter((i) => i.complete && i.naturalWidth === 0).length,
    credits: !!document.body.innerText.match(/Photography:/),
    overflow: document.documentElement.scrollWidth - innerWidth,
  }))
  console.log(r.padEnd(11), JSON.stringify(m), errs.length ? 'ERR ' + errs[0] : '')
  await p.evaluate(() => scrollTo({ top: innerHeight * 0.5, behavior: 'instant' }))
  await p.waitForTimeout(900)
  await p.screenshot({ path: `shots/ph-${r}.png` })
  await p.close()
}
await b.close()

for (const [f] of SLOTS) rmSync(`public/${f}`)
rmSync('public/credits.json')
console.log('placeholders removed')
