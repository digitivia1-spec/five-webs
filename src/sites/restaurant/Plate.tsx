import { useEffect, useRef, useState } from 'react'
import { DISHES } from './dishes'
import { prefersReducedMotion } from '../../lib/device'

const SRC = (n: number) => `${import.meta.env.BASE_URL}food/0${n + 1}.jpg`

/**
 * Probe for the first photograph once. If it is there the site uses real
 * photography; if it is not, the caller falls back to the procedural plate.
 * Nothing about the layout changes either way.
 */
export function useFoodPhotos() {
  const [has, setHas] = useState<boolean | null>(null)
  useEffect(() => {
    let alive = true
    const img = new Image()
    img.onload = () => alive && setHas(true)
    img.onerror = () => alive && setHas(false)
    img.src = SRC(0)
    return () => {
      alive = false
    }
  }, [])
  return has
}

/**
 * The photograph, treated rather than pasted.
 *
 * A stock food shot dropped straight onto this page would sit on top of it like
 * a sticker: different white balance, different grain, hard rectangle. So each
 * image is masked to a plate, graded toward its own dish colour, given the same
 * film grain the rest of the site carries, and slid with the same thumb offset
 * that moves the type. The result reads as one photograph of one room.
 */
export default function Plate({
  index,
  deck,
  progress,
}: {
  index: number
  deck: { i: number; t: number }
  progress: { p: number }
}) {
  const track = useRef<HTMLDivElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const reduced = prefersReducedMotion()

  useEffect(() => {
    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (track.current) {
        const off = deck.i + deck.t
        track.current.style.transform = `translate3d(${-off * 100}%, 0, 0)`
      }
      if (wrap.current && !reduced) {
        // a little parallax against the page, so the plate is in the scene
        // rather than stuck to the glass
        wrap.current.style.transform = `translate3d(0, ${progress.p * -46}px, 0)`
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [deck, progress, reduced])

  return (
    <div
      ref={wrap}
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-[34%] w-[min(92vw,520px)] -translate-x-1/2"
    >
      <div className="relative aspect-square overflow-hidden rounded-full">
        <div ref={track} className="flex h-full w-full will-change-transform">
          {DISHES.map((d, k) => (
            <div key={d.n} className="relative h-full w-full shrink-0">
              <img
                src={SRC(k)}
                alt={d.en}
                loading={k <= 1 ? 'eager' : 'lazy'}
                decoding="async"
                className="h-full w-full object-cover"
                style={{ filter: 'saturate(0.88) contrast(1.05)' }}
              />
              {/* grade toward this dish's own colour */}
              <div
                className="absolute inset-0"
                style={{
                  background: `rgb(${d.lit.map((v) => Math.round(v * 255)).join(',')})`,
                  mixBlendMode: 'overlay',
                  opacity: 0.2,
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background: `rgb(${d.deep.map((v) => Math.round(v * 255)).join(',')})`,
                  mixBlendMode: 'multiply',
                  opacity: 0.16,
                }}
              />
            </div>
          ))}
        </div>

        {/* vignette into the page, so there is no hard circular cut */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 46%, rgba(20,11,6,0) 52%, rgba(20,11,6,0.55) 80%, rgba(20,11,6,0.95) 100%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.14] mix-blend-overlay"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      </div>

      {/* the shadow the plate casts on the table */}
      <div
        className="absolute inset-x-[12%] top-[86%] h-[14%] rounded-[50%]"
        style={{ background: 'radial-gradient(closest-side, rgba(0,0,0,0.6), rgba(0,0,0,0))' }}
      />
      <span className="sr-only">{DISHES[index].en}</span>
    </div>
  )
}
