import { lazy, Suspense, useMemo, useState } from 'react'
import snapshot from '../data/contributions.json'
import { toWeeks, type Day } from '../lib/calendar'
import { CV, EMAIL, GITHUB } from '../data/content'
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
  const env = useMemo(() => ({
    gl: webgl(),
    fine: matchMedia('(pointer: fine)').matches,
    still: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }), [])

  return (
    <header id="top" className="page grid gap-10 pb-14 pt-28 lg:grid-cols-12 lg:gap-8 lg:pb-20 lg:pt-36">
      <div className="lg:col-span-5">
        <div className="flex items-center gap-4">
          <img src="/img/portrait-192.jpg" alt="Portrait of CJ Walet" width={64} height={64} className="h-16 w-16 rounded-[3px] object-cover" />
          <p className="meta leading-snug">
            BSIT, Quezon City University
            <br />
            Quezon City, Philippines
          </p>
        </div>
        <h1 className="mt-8 text-[2.5rem] font-semibold leading-[1.05] tracking-[-0.025em] sm:text-[3.25rem]">
          Charles James “CJ” Walet
        </h1>
        <p className="mt-3 text-lg text-muted">Web and mobile developer</p>
        <p className="mt-6 max-w-[34rem] text-[1.0625rem] leading-relaxed">
          I build working systems end to end: point of sale for a vegan food stall, an admin suite for a construction company, online ordering
          for a sundae shop, a parish registration system, a campus library portal, and a fitness app that runs on phones.
        </p>
        <p className="mt-4 max-w-[34rem] leading-relaxed text-muted">Open to internship and entry-level developer roles.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a className="btn-primary" href={CV} download="Walet_Charles_James_CV.pdf">Download CV</a>
          <a className="btn-quiet" href={`mailto:${EMAIL}`}>Email me</a>
          <a className="btn-quiet" href={`https://github.com/${GITHUB}`} target="_blank" rel="noreferrer">GitHub</a>
        </div>
      </div>

      <figure className="lg:col-span-7">
        <div className="relative h-[13rem] border-b border-rule sm:h-[22rem] lg:h-[24rem]" style={{ touchAction: 'pan-y' }}>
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
          <span className="meta min-h-[1.25rem] text-ink" aria-live="polite">
            {hover ? `${fmt(hover.date)}: ${hover.count} contribution${hover.count === 1 ? '' : 's'}` : env.fine && env.gl ? 'Drag to turn · hover a bar' : ''}
          </span>
        </figcaption>
      </figure>
    </header>
  )
}
