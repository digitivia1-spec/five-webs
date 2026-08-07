# five-webs

Five landing pages, one repo. Mobile-first: designed at 390x844 and 360x800 before
anything else, then adapted upward.

Vite + React + TypeScript, @react-three/fiber + drei, GSAP (ScrollTrigger, SplitText,
CustomEase), Lenis, Tailwind v4. No photography, no video, no model files: every
visual is geometry, shader, SVG, CSS or type.

| # | Route | Subject | Signature touch interaction |
|---|---|---|---|
| 01 | `#/commerce` | Shelf speaker | Horizontal drag spins the object with real inertia and lands a quarter turn; the spec sheet follows the face you land on |
| 02 | `#/clinic` | Clinic | — |
| 03 | `#/estate` | Real estate | — |
| 04 | `#/restaurant` | Restaurant | — |
| 05 | `#/automotive` | Automotive | — |

## Local

```bash
npm install
npm run dev
```

## QA harness

`shots.mjs` walks a route through its faces and scroll stations at a given viewport.
`qa.mjs` sweeps 360/390/430/768/1280 plus reduced-motion and reports horizontal
overflow. Both write PNGs to `shots/` (gitignored).

```bash
node qa.mjs http://localhost:5173/five-webs/#/commerce c
```

## Notes

- Lenis runs on pointer-fine devices only. On touch it fights the platform
  momentum scroller, so native scroll is kept and ScrollTrigger listens to it.
- Spin physics integrate at a fixed 1/60 step so a phone dropping to 30fps does
  not make the object feel heavier.
- `perfTier()` drops perforation and knurl counts, and low tier renders the SVG
  poster instead of WebGL.
