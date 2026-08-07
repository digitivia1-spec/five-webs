// Structural probe of reference sites. No forms, no logins, no data entry:
// it reads the public DOM and reports how these pages are actually built.
import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'node:fs'

const SITES = process.argv.slice(2)
mkdirSync('research/shots', { recursive: true })

const b = await chromium.launch()
const out = []

for (const url of SITES) {
  const host = new URL(url).host.replace(/^www\./, '')
  const rec = { host, ok: false }
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      userAgent:
        'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Mobile Safari/537.36',
    })
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 })
    await p.waitForTimeout(6000)
    await p.screenshot({ path: `research/shots/${host}-390.png` })

    Object.assign(
      rec,
      await p.evaluate(() => {
        const q = (s) => document.querySelectorAll(s).length
        const txt = (e) => (e?.innerText || '').trim().replace(/\s+/g, ' ')
        const header =
          document.querySelector('header') ||
          document.querySelector('[class*="header" i]') ||
          document.querySelector('nav')
        const footer =
          document.querySelector('footer') || document.querySelector('[class*="footer" i]')

        // top-level section rhythm
        const main = document.querySelector('main') || document.body
        const blocks = [...main.children].filter(
          (e) => e.getBoundingClientRect().height > 120,
        )

        const sizes = new Set()
        for (const e of document.querySelectorAll('h1,h2,h3,p,a,span,button,li')) {
          const fs = parseFloat(getComputedStyle(e).fontSize)
          if (fs) sizes.add(Math.round(fs))
        }

        const h1 = document.querySelector('h1')
        const h1fs = h1 ? Math.round(parseFloat(getComputedStyle(h1).fontSize)) : null

        const fams = {}
        for (const e of document.querySelectorAll('h1,h2,p,a,button')) {
          const f = getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '')
          fams[f] = (fams[f] || 0) + 1
        }

        return {
          ok: true,
          title: document.title.slice(0, 70),
          docH: document.body.scrollHeight,
          screens: +(document.body.scrollHeight / innerHeight).toFixed(1),
          topBlocks: blocks.length,
          headerLinks: header ? header.querySelectorAll('a,button').length : 0,
          headerSticky: header
            ? ['fixed', 'sticky'].includes(getComputedStyle(header).position)
            : false,
          hasBurger: !!document.querySelector(
            '[aria-label*="menu" i],[class*="burger" i],[class*="hamburger" i],[aria-controls*="menu" i]',
          ),
          footerLinks: footer ? footer.querySelectorAll('a').length : 0,
          footerText: txt(footer).slice(0, 220),
          canvases: q('canvas'),
          videos: q('video'),
          imgs: q('img'),
          svgs: q('svg'),
          forms: q('form'),
          inputs: q('input'),
          details: q('details'),
          buttons: q('button'),
          h2s: q('h2'),
          h1: txt(h1).slice(0, 90),
          h1fs,
          typeSteps: [...sizes].sort((a, b) => b - a).slice(0, 12),
          fams: Object.entries(fams)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4),
          bg: getComputedStyle(document.body).backgroundColor,
        }
      }),
    )
    await p.close()
  } catch (e) {
    rec.err = String(e).slice(0, 90)
  }
  console.log(rec.host, rec.ok ? `${rec.screens} screens` : rec.err)
  out.push(rec)
}

writeFileSync('research/probe.json', JSON.stringify(out, null, 2))
await b.close()
