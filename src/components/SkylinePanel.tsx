import { lazy, Suspense, useMemo, useState } from 'react'
import snapshot from '../data/contributions.json'
import { toWeeks, type Day } from '../lib/calendar'
import { reducedMotion } from '../lib/motion'
import type { SkylineDay } from './Skyline'

const Skyline = lazy(() => import('./Skyline'))
const ACCOUNT_CREATED = '2024-11-05'

const snap = snapshot as unknown as { byYear: Record<string, { days: Day[] }> }
// One band per calendar year (oldest at the back); weeks keep their real column so years line up.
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

/** Every contribution since the account opened, as a 3D skyline you can turn and inspect. */
export default function SkylinePanel() {
  const [hover, setHover] = useState<SkylineDay | null>(null)
  const env = useMemo(() => ({ gl: webgl(), fine: matchMedia('(pointer: fine)').matches, still: reducedMotion() }), [])
  return (
    <figure className="surface overflow-hidden">
      <div className="relative h-[15rem] sm:h-[22rem] lg:h-[26rem]" style={{ touchAction: 'pan-y' }}>
        {env.gl ? (
          <Suspense fallback={null}>
            <Skyline days={skyDays} years={years} interactive={env.fine} animate={!env.still} onHover={setHover} />
          </Suspense>
        ) : null}
      </div>
      <figcaption className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-rule px-5 py-3">
        <span className="meta">{total} contributions over {activeDays} days since {fmt(ACCOUNT_CREATED)} · one row per year, one bar per day</span>
        <span className="meta min-h-[1.25rem] text-sky" aria-live="polite">
          {hover ? `${fmt(hover.date)}: ${hover.count} contribution${hover.count === 1 ? '' : 's'}` : env.fine && env.gl ? 'Drag to turn · hover a bar' : ''}
        </span>
      </figcaption>
    </figure>
  )
}
