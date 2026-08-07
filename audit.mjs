// Same metrics the reference probe collected, run against my own routes so the
// comparison is like for like rather than a feeling.
import { chromium } from 'playwright'

const b = await chromium.launch()
const base = process.argv[2] ?? 'http://localhost:5173/five-webs/#/'

for (const r of ['commerce', 'clinic', 'estate', 'restaurant', 'automotive']) {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  await p.goto(base + r, { waitUntil: 'networkidle' })
  await p.waitForTimeout(2500)
  // scroll the whole page so lazy reveals materialise before counting
  await p.evaluate(async () => {
    const h = document.body.scrollHeight
    for (let y = 0; y < h; y += innerHeight * 0.8) {
      scrollTo({ top: y, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 90))
    }
    scrollTo({ top: 0, behavior: 'instant' })
  })
  await p.waitForTimeout(600)
  const m = await p.evaluate(() => {
    const header = document.querySelector('header')
    const footer = document.querySelector('footer')
    const sizes = new Set()
    for (const e of document.querySelectorAll('h1,h2,h3,p,a,span,button,li,dt,dd,summary')) {
      const fs = parseFloat(getComputedStyle(e).fontSize)
      if (fs) sizes.add(Math.round(fs))
    }
    return {
      screens: +(document.body.scrollHeight / innerHeight).toFixed(1),
      hdr: header ? header.querySelectorAll('a,button').length : 0,
      burger: !!document.querySelector('[aria-label*="menu" i]'),
      ftr: footer ? footer.querySelectorAll('a').length : 0,
      btn: document.querySelectorAll('button').length,
      a: document.querySelectorAll('a').length,
      h2: document.querySelectorAll('h2').length,
      inp: document.querySelectorAll('input').length,
      det: document.querySelectorAll('details').length,
      type: sizes.size,
      overflow: document.documentElement.scrollWidth - innerWidth,
    }
  })
  console.log(
    [
      r.padEnd(11),
      m.screens + 'sc',
      m.hdr + 'hdr',
      m.burger ? 'burger' : '-',
      m.ftr + 'ftr',
      m.btn + 'btn',
      m.a + 'a',
      m.h2 + 'h2',
      m.inp + 'inp',
      m.det + 'faq',
      m.type + 'type',
      'ovf:' + m.overflow,
    ].join(' | '),
  )
  await p.close()
}
await b.close()
