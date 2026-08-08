// Contact sheet. Nothing gets used until it has been looked at.
import { chromium } from 'playwright'
import { readFileSync, readdirSync } from 'node:fs'

const files = readdirSync('assets/candidates').filter((f) => f.endsWith('.jpg')).sort()
const b64 = (f) => readFileSync(`assets/candidates/${f}`).toString('base64')

const cells = files
  .map(
    (f) => `<figure style="margin:0">
      <img src="data:image/jpeg;base64,${b64(f)}" style="width:100%;aspect-ratio:1;object-fit:cover;display:block;background:#222">
      <figcaption style="font:11px ui-monospace;color:#fff;background:#000;padding:3px 4px">${f.replace('.jpg', '')}</figcaption>
    </figure>`,
  )
  .join('')

const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 1200, height: 200 } })
await p.setContent(
  `<body style="margin:0;background:#111"><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px">${cells}</div></body>`,
)
await p.waitForTimeout(500)
await p.screenshot({ path: 'assets/sheet.png', fullPage: true })
await b.close()
console.log(files.length, 'candidates on the sheet')
