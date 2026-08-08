/**
 * Pull candidate photography from Wikimedia Commons.
 *
 * Openverse anonymous access is behind a bot challenge and 429s almost
 * immediately, so Commons is the source: no key, a documented rate limit, and
 * licence metadata attached to every file.
 *
 * Everything here is a candidate. Nothing gets used until it has been looked at
 * and chosen, and every chosen file carries its author and licence into the
 * site's credits.
 */
import { mkdirSync, writeFileSync } from 'node:fs'

const UA = 'five-webs-portfolio/1.0 (static site build; contact via repo issues)'
const API = 'https://commons.wikimedia.org/w/api.php'

const SLOTS = [
  { id: 'rst-01', q: 'flatbread tandoor naan' },
  { id: 'rst-02', q: 'baba ghanoush eggplant dish' },
  { id: 'rst-03', q: 'saffron rice pilaf' },
  { id: 'rst-04', q: 'roast lamb shoulder' },
  { id: 'rst-05', q: 'pickled turnip torshi' },
  { id: 'rst-06', q: 'clotted cream honey dessert' },
  { id: 'car-hero', q: 'sports car black studio' },
  { id: 'car-detail', q: 'alloy wheel rim car' },
  { id: 'cli-room', q: 'medical examination room' },
  { id: 'cli-care', q: 'doctor stethoscope patient' },
  { id: 'est-facade', q: 'modernist apartment building facade' },
  { id: 'est-interior', q: 'minimalist interior window daylight' },
  { id: 'com-desk', q: 'headphones studio still life' },
]

const OK_LICENCE = /^(cc0|public domain|pdm|cc by|cc-by)/i
const BAD_LICENCE = /(nc|nd|non-commercial|noderiv)/i

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Egress from here is rate limited hard. Back off and keep trying rather than
 *  dropping a whole slot on the first 429. */
async function api(params, tries = 5) {
  const u = new URL(API)
  for (const [k, v] of Object.entries({ format: 'json', origin: '*', ...params }))
    u.searchParams.set(k, String(v))
  for (let i = 0; i < tries; i++) {
    const r = await fetch(u, { headers: { 'User-Agent': UA } })
    if (r.ok) return r.json()
    if (r.status !== 429 && r.status < 500) throw new Error(`HTTP ${r.status}`)
    await sleep(4000 * Math.pow(1.8, i))
  }
  throw new Error('HTTP 429 after retries')
}

async function grab(src, tries = 4) {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(src, { headers: { 'User-Agent': UA } })
    if (r.ok) return Buffer.from(await r.arrayBuffer())
    if (r.status !== 429 && r.status < 500) return null
    await sleep(3500 * Math.pow(1.8, i))
  }
  return null
}

mkdirSync('assets/candidates', { recursive: true })
const manifest = []

for (const s of SLOTS) {
  let pages = {}
  try {
    const j = await api({
      action: 'query',
      generator: 'search',
      gsrsearch: `filetype:bitmap ${s.q}`,
      gsrnamespace: 6,
      gsrlimit: 24,
      prop: 'imageinfo',
      iiprop: 'url|size|extmetadata',
      iiurlwidth: 1600,
    })
    pages = j.query?.pages ?? {}
  } catch (e) {
    console.log(s.id.padEnd(13), 'query failed', String(e).slice(0, 40))
    await sleep(1200)
    continue
  }

  let n = 0
  for (const p of Object.values(pages)) {
    if (n >= 5) break
    const info = p.imageinfo?.[0]
    if (!info) continue
    const meta = info.extmetadata ?? {}
    const lic = String(meta.LicenseShortName?.value ?? '')
    if (!OK_LICENCE.test(lic) || BAD_LICENCE.test(lic)) continue
    if ((info.width ?? 0) < 1100) continue

    const src = info.thumburl || info.url
    try {
      const buf = await grab(src)
      if (!buf || buf.length < 45_000) continue
      const file = `assets/candidates/${s.id}-${n}.jpg`
      writeFileSync(file, buf)
      manifest.push({
        slot: s.id,
        n,
        file,
        title: String(meta.ObjectName?.value ?? p.title ?? '').replace(/<[^>]+>/g, ''),
        author: String(meta.Artist?.value ?? 'Unknown').replace(/<[^>]+>/g, '').trim().slice(0, 90),
        license: lic,
        page: `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title)}`,
        w: info.thumbwidth ?? info.width,
        h: info.thumbheight ?? info.height,
        kb: Math.round(buf.length / 1024),
      })
      n++
      await sleep(900)
    } catch {
      /* skip anything that will not download */
    }
  }
  console.log(s.id.padEnd(13), `${n} candidates`)
  await sleep(2500)
}

writeFileSync('assets/candidates.json', JSON.stringify(manifest, null, 2))
console.log('total downloaded:', manifest.length)
