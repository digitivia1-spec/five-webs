/**
 * Pexels fetcher. The key is read from the environment, never from this file
 * and never from the repo, which is also the only way it should ever be done:
 * a key committed to source is a key that leaks.
 *
 *   PowerShell:  $env:PEXELS_KEY="your-key"; node assets/pexels.mjs
 *   bash:        PEXELS_KEY=your-key node assets/pexels.mjs
 *
 * Downloads straight into public/, correctly sized and cropped, and writes the
 * photographer credits the Pexels licence asks for into public/credits.json.
 */
import { mkdirSync, writeFileSync } from 'node:fs'

const KEY = process.env.PEXELS_KEY
if (!KEY) {
  console.error(
    'No PEXELS_KEY in the environment.\n' +
      '  PowerShell:  $env:PEXELS_KEY="..."; node assets/pexels.mjs\n' +
      '  bash:        PEXELS_KEY=... node assets/pexels.mjs',
  )
  process.exit(1)
}

/** slot -> query. Orientation and size are chosen per slot by how the page
 *  crops it: the dishes become circles, the rest are wide bands. */
const SLOTS = [
  { out: 'food/01.jpg', q: 'flatbread bread', o: 'square' },
  { out: 'food/02.jpg', q: 'baba ganoush eggplant dip', o: 'square' },
  { out: 'food/03.jpg', q: 'saffron rice', o: 'square' },
  { out: 'food/04.jpg', q: 'roast lamb meat plate', o: 'square' },
  { out: 'food/05.jpg', q: 'pickled vegetables', o: 'square' },
  { out: 'food/06.jpg', q: 'cream dessert honey', o: 'square' },
  { out: 'car/hero.jpg', q: 'sports car dark studio', o: 'landscape' },
  { out: 'car/detail.jpg', q: 'car wheel rim close up', o: 'landscape' },
  { out: 'clinic/room.jpg', q: 'bright calm clinic interior', o: 'landscape' },
  { out: 'clinic/care.jpg', q: 'doctor consultation patient', o: 'landscape' },
  { out: 'estate/facade.jpg', q: 'modern building facade architecture', o: 'landscape' },
  { out: 'estate/interior.jpg', q: 'minimal interior daylight window', o: 'landscape' },
  { out: 'commerce/desk.jpg', q: 'headphones on desk', o: 'landscape' },
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const credits = []

for (const s of SLOTS) {
  const url =
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(s.q)}` +
    `&orientation=${s.o}&per_page=1&size=large`
  try {
    const r = await fetch(url, { headers: { Authorization: KEY } })
    if (!r.ok) {
      console.log(s.out.padEnd(22), `HTTP ${r.status}`)
      await sleep(800)
      continue
    }
    const j = await r.json()
    const ph = j.photos?.[0]
    if (!ph) {
      console.log(s.out.padEnd(22), 'no result')
      continue
    }
    // large2x is ~1880px wide, the right size for a phone at dpr 2
    const img = await fetch(ph.src.large2x ?? ph.src.large)
    const buf = Buffer.from(await img.arrayBuffer())
    mkdirSync(`public/${s.out.split('/')[0]}`, { recursive: true })
    writeFileSync(`public/${s.out}`, buf)
    credits.push({
      file: s.out,
      photographer: ph.photographer,
      url: ph.url,
      source: 'Pexels',
    })
    console.log(s.out.padEnd(22), `${Math.round(buf.length / 1024)} KB — ${ph.photographer}`)
    await sleep(500)
  } catch (e) {
    console.log(s.out.padEnd(22), 'failed', String(e).slice(0, 50))
  }
}

writeFileSync('public/credits.json', JSON.stringify(credits, null, 2))
console.log(`\n${credits.length} images written, credits in public/credits.json`)
console.log('Now: npm run build, then commit and push. Revoke the key when done.')
