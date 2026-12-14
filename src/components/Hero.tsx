import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react'
import snapshot from '../data/contributions.json'
import { toWeeks, type Day } from '../lib/calendar'
import { CV, EMAIL, GITHUB } from '../data/content'
import { gsap, reducedMotion, useSplitReveal, EASE } from '../lib/motion'
import type { SkylineDay } from './Skyline'

const Skyline = lazy(() => import('./Skyline'))
const ACCOUNT_CREATED = '2024-11-05'

const snap = snapshot as unknown as { byYear: Record<string, { days: Day[] }> }
// One band per calendar year (oldest at the back), weeks keep their real column so years line up.
const years = Object.keys(snap.byYear).sort()
const skyDays: SkylineDay[] = years.flatMap((y, band) =>
  toWeeks(snap.byYear[y].days).flatMap((w, col) => w.flatMap((c, row) => (c && c.date >= ACCOUNT_CREATED ? [{ ...c, col, row, band }] : []))),
)
const total = skyDays.reduce((s, d) => s + d.count, 0)
const activeDays = skyDays.filter(d => d.count > 0).length

const fmt = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

function webgl() {
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

export default function Hero() {
  const [hover, setHover] = useState<SkylineDay | null>(null)
  const root = useRef<HTMLElement>(null)
  const name = useRef<HTMLHeadingElement>(null)
  const env = useMemo(() => ({ gl: webgl(), fine: matchMedia('(pointer: fine)').matches, still: reducedMotion() }), [])

  useSplitReveal(name, { type: 'chars', onLoad: true, delay: 0.15 })

  useLayoutEffect(() => {
    if (env.still || !root.current) return
    const ctx = gsap.context(() => {
      gsap.from('[data-hero-fade]', { y: 24, opacity: 0, duration: 1, ease: EASE, stagger: 0.08, delay: 0.7 })
      // Kinetic exit: the name drifts up and loosens as the hero scrolls away.
      gsap.to(name.current, {
        yPercent: -18, letterSpacing: '0.04em', opacity: 0.25, ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <header id="top" ref={root} className="page relative flex min-h-[100svh] flex-col justify-end pb-14 pt-28 lg:pb-20">
      <div data-hero-fade className="flex items-center gap-4">
        <img src="/img/portrait-192.jpg" alt="Portrait of CJ Walet" width={56} height={56} className="h-14 w-14 rounded-full object-cover ring-2 ring-accent/60" />
        <p className="meta leading-snug">
          BSIT · Quezon City University
          <br />
          <span className="text-sky">Open to internship and entry-level roles</span>
        </p>
      </div>

      <h1 ref={name} aria-label="Charles James “CJ” Walet"
        className="mt-8 font-display font-extrabold uppercase leading-[0.86] tracking-[-0.035em] text-[clamp(2.5rem,6.3vw,7rem)]">
        <span aria-hidden="true" className="block">Charles James</span>
        <span aria-hidden="true" className="block"><span className="text-accent">“CJ”</span> Walet</span>
      </h1>

      <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
        <div className="lg:col-span-5">
          <p data-hero-fade className="font-display text-xl font-bold uppercase tracking-tight text-sky">Web &amp; mobile developer</p>
          <p data-hero-fade className="mt-4 max-w-[36rem] text-[1.0625rem] leading-relaxed text-ink/85">
            I build working systems end to end: point of sale for a vegan food stall, an admin suite for a construction company, online ordering
            for a sundae shop, a parish registration system, a campus library portal, and a fitness app that runs on phones.
          </p>
          <div data-hero-fade className="mt-8 flex flex-wrap gap-3">
            <a className="btn-primary" href={CV} download="Walet_Charles_James_CV.pdf">Download CV</a>
            <a className="btn-quiet" href={`mailto:${EMAIL}`}>Email me</a>
            <a className="btn-quiet" href={`https://github.com/${GITHUB}`} target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>

        <figure data-hero-fade className="lg:col-span-7">
          <div className="surface relative h-[14rem] overflow-hidden sm:h-[20rem] lg:h-[22rem]" style={{ touchAction: 'pan-y' }}>
            {env.gl ? (
              <Suspense fallback={null}>
                <Skyline days={skyDays} years={years} interactive={env.fine} animate={!env.still} onHover={setHover} />
              </Suspense>
            ) : null}
          </div>
          <figcaption className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1">
            <span className="meta">
              {total} GitHub contributions over {activeDays} days since {fmt(ACCOUNT_CREATED)}. One row per year, one bar per day.
            </span>
            <span className="meta min-h-[1.25rem] text-sky" aria-live="polite">
              {hover ? `${fmt(hover.date)}: ${hover.count} contribution${hover.count === 1 ? '' : 's'}` : env.fine && env.gl ? 'Drag to turn · hover a bar' : ''}
            </span>
          </figcaption>
        </figure>
      </div>
    </header>
  )
}
