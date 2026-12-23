import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import snapshot from '../data/contributions.json'
import { describe, isoToday, monthLabels, toWeeks, type Cell, type Day } from '../lib/calendar'
import { GITHUB } from '../data/content'

type Calendar = { total: number; days: Day[] }
type Snapshot = { generatedAt: string; years: number[]; last: Calendar; byYear: Record<string, Calendar> }
const snap = snapshot as unknown as Snapshot
type View = 'last' | number

const DAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', '']

export default function Activity() {
  const [view, setView] = useState<View>('last')
  const [years, setYears] = useState<number[]>(snap.years)
  const [live, setLive] = useState<Record<string, Calendar>>({})
  const [loading, setLoading] = useState(false)
  const key = String(view)
  // The page is prerendered, so the first paint must use the build's date, not the visitor's.
  const [today, setToday] = useState(snap.generatedAt.slice(0, 10))
  useEffect(() => setToday(isoToday()), [])

  // Snapshot renders instantly; the API (GitHub GraphQL on Vercel) replaces it when it answers.
  useEffect(() => {
    if (live[key]) return setLoading(false)
    const ctrl = new AbortController()
    setLoading(true)
    fetch(`/api/github-contributions${view === 'last' ? '' : `?year=${view}`}`, { signal: ctrl.signal })
      .then(r => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : Promise.reject(r.status)))
      .then(d => {
        if (!Array.isArray(d.days) || typeof d.total !== 'number') return
        setLive(prev => ({ ...prev, [key]: { total: d.total, days: d.days } }))
        if (Array.isArray(d.years) && d.years.length) setYears(d.years)
      })
      .catch(() => {})
      .finally(() => !ctrl.signal.aborted && setLoading(false))
    return () => ctrl.abort()
  }, [key])

  const data = live[key] ?? (view === 'last' ? snap.last : snap.byYear[key]) ?? { total: 0, days: [] }
  const weeks = useMemo(() => toWeeks(data.days, today), [data, today])
  const months = useMemo(() => monthLabels(weeks), [weeks])
  const selectedYear = view === 'last' ? years[0] : view

  return (
    <div className="gh">
      <div className="flex flex-col-reverse gap-4 md:flex-row md:items-start">
        <div className="min-w-0 flex-1">
          <h3 className="gh-title">
            {data.total.toLocaleString()} contribution{data.total === 1 ? '' : 's'} in {view === 'last' ? 'the last year' : view}
          </h3>
          <div className="gh-box" aria-busy={loading}>
            <Graph weeks={weeks} months={months} dim={loading && !live[key]} />
            <div className="gh-footer">
              <a className="gh-muted-link" href="https://docs.github.com/articles/why-are-my-contributions-not-showing-up-on-my-profile" target="_blank" rel="noreferrer">
                Learn how we count contributions
              </a>
              <div className="flex items-center gap-[3px]" aria-hidden="true">
                <span className="mr-1">Less</span>
                {[0, 1, 2, 3, 4].map(l => <span key={l} className="gh-cell inline-block" data-level={l} />)}
                <span className="ml-1">More</span>
              </div>
            </div>
          </div>
        </div>
        <nav aria-label="Contribution year" className="md:w-24 md:shrink-0 md:pt-8">
          <ul className="flex gap-1 overflow-x-auto md:flex-col">
            {years.map(y => (
              <li key={y}>
                <button type="button" className="gh-year" aria-current={y === selectedYear ? 'true' : undefined} onClick={() => setView(y)}>
                  {y}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="sr-only" aria-live="polite">
        {data.total} contributions {view === 'last' ? 'in the last year' : `in ${view}`} on github.com/{GITHUB}.
      </p>
    </div>
  )
}

function Graph({ weeks, months, dim }: { weeks: Cell[][]; months: { col: number; label: string }[]; dim: boolean }) {
  const scroller = useRef<HTMLDivElement>(null)
  const [focus, setFocus] = useState<[number, number] | null>(null)
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null)

  // Like github.com on narrow screens: start scrolled to the most recent weeks.
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
    setFocus(null)
  }, [weeks])

  const show = (el: HTMLElement, cell: NonNullable<Cell>) => {
    const box = scroller.current!.parentElement!.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    setTip({ text: describe(cell), x: r.left - box.left + r.width / 2, y: r.top - box.top })
  }

  const lastCell = useMemo(() => {
    for (let c = weeks.length - 1; c >= 0; c--) for (let r = 6; r >= 0; r--) if (weeks[c][r]) return [c, r] as [number, number]
    return null
  }, [weeks])
  const active = focus ?? lastCell

  // Roving tabindex: one tab stop for the whole grid, arrow keys move between days.
  const move = (e: KeyboardEvent) => {
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]
    if (!d || !active) return
    e.preventDefault()
    const c = active[0] + d[0], r = active[1] + d[1]
    if (!weeks[c]?.[r]) return
    setFocus([c, r])
    scroller.current?.querySelector<HTMLElement>(`[data-pos="${c}-${r}"]`)?.focus()
  }

  return (
    <div className="relative">
      <div ref={scroller} className="overflow-x-auto px-2 pb-1 pt-2" style={{ opacity: dim ? 0.55 : 1, transition: 'opacity 150ms' }}>
        <table className="gh-table" role="grid" aria-label="Contribution graph" aria-readonly="true" onKeyDown={move}>
          <caption className="sr-only">Contribution graph, one column per week, Sunday to Saturday</caption>
          <thead>
            <tr style={{ height: 15 }}>
              <td style={{ width: 28 }} />
              {weeks.map((_, col) => {
                const m = months.find(x => x.col === col)
                return <td key={col} className="gh-month">{m && <span>{m.label}</span>}</td>
              })}
            </tr>
          </thead>
          <tbody>
            {DAY_LABELS.map((label, row) => (
              <tr key={row} style={{ height: 10 }}>
                <td className="gh-day">{label && <span>{label}</span>}</td>
                {weeks.map((week, col) => {
                  const cell = week[row]
                  if (!cell) return <td key={col} />
                  const isActive = active?.[0] === col && active?.[1] === row
                  return (
                    <td
                      key={col}
                      role="gridcell"
                      tabIndex={isActive ? 0 : -1}
                      data-pos={`${col}-${row}`}
                      data-level={cell.level}
                      className="gh-cell"
                      aria-label={describe(cell)}
                      onMouseEnter={e => show(e.currentTarget, cell)}
                      onMouseLeave={() => setTip(null)}
                      onFocus={e => { setFocus([col, row]); show(e.currentTarget, cell) }}
                      onBlur={() => setTip(null)}
                    />
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tip && (
        <div className="gh-tip" role="presentation" style={{ left: tip.x, top: tip.y }}>
          {tip.text}
        </div>
      )}
    </div>
  )
}
