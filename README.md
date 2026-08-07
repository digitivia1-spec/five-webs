# five-webs

Five landing pages, one repo. Mobile-first in the literal sense: every layout was
designed and judged at 390x844 and 360x800 first, then adapted upward.

Vite + React + TypeScript, @react-three/fiber + drei, GSAP (ScrollTrigger,
SplitText, CustomEase), Lenis, Tailwind v4. No photography, no video, no model
files: every visual is geometry, GLSL, inline SVG, CSS or type.

| # | Route | Subject | Signature touch interaction |
|---|---|---|---|
| 01 | `#/commerce` | Headphones | Horizontal drag spins them with real inertia and lands a quarter turn; the spec follows the face you land on. Buying is a slide, then the bar becomes a stepper and a live total |
| 02 | `#/clinic` | Clinic, EN/AR | Booking in one thumb: day chips, a time wheel you roll, then press and hold to commit |
| 03 | `#/estate` | Nine storey building | Scroll lifts the stacked plan into massing; drag the floor rail and the camera rides to that plate while its plan redraws |
| 04 | `#/restaurant` | Menu, EN/AR | Swipe between dishes and the shader wall interpolates with your thumb, not on release |
| 05 | `#/automotive` | Forged wheel | One swipe interpolates the paint (colour, metalness, clearcoat, flake) and turns the wheel at the same time |

## Authored eases

One CustomEase per site, used on every timeline on that site: `mass`, `breath`,
`plumb`, `simmer`, `torque`. Defined in `src/lib/eases.ts`.

## Local

```bash
npm install
npm run dev
```

## QA harness

- `page.mjs <url> <tag> [w] [h]` — hero plus seven scroll stations, reports
  horizontal overflow and the offending elements.
- `qa.mjs <url> <tag>` — sweeps 360/390/430/768/1280 plus reduced-motion.
- `shots.mjs`, `bag.mjs`, `swipe.mjs`, `ar.mjs` — interaction-specific captures
  (drag-to-spin, slide-to-add, dish swipe, Arabic RTL).

All write PNGs to `shots/` (gitignored).

## Notes

- Lenis runs on pointer-fine devices only. On touch it fights the platform
  momentum scroller, so native scroll is kept and ScrollTrigger listens to it.
- Spin physics integrate at a fixed 1/60 step so a phone dropping to 30fps does
  not make an object feel heavier.
- `perfTier()` scales geometry segments, instance counts, shader octaves and env
  map resolution. Low tier and no-WebGL render a hand-drawn SVG of the same
  subject rather than an empty frame.
- Every canvas sets `frameloop: 'never'` while the tab is hidden.
- Arabic subtrees cancel every letter-spacing utility and swap the mono stack,
  because tracking pulls joined letterforms apart.
