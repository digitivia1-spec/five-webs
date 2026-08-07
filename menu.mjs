import { chromium } from 'playwright'
const b = await chromium.launch()
const base = process.argv[2] ?? 'http://localhost:5173/five-webs/#/'
for (const r of ['commerce', 'clinic', 'estate', 'restaurant', 'automotive']) {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  })
  await p.goto(base + r, { waitUntil: 'networkidle' })
  await p.waitForTimeout(2200)
  await p.getByRole('button', { name: 'Open menu' }).click()
  await p.waitForTimeout(1400)
  await p.screenshot({ path: `shots/menu-${r}.png` })
  await p.close()
}
await b.close()
