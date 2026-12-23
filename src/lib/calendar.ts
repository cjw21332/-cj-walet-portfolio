export type Day = [date: string, count: number, level: number]
export type Cell = { date: string; count: number; level: number } | null

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const isoToday = () => new Date().toISOString().slice(0, 10)

/** Sunday-first week columns, like github.com. Future days are hidden. */
export function toWeeks(days: Day[], today = isoToday()): Cell[][] {
  const visible = days.filter(d => d[0] <= today)
  if (!visible.length) return []
  const lead = new Date(`${visible[0][0]}T00:00:00Z`).getUTCDay()
  const cells: Cell[] = [...Array<Cell>(lead).fill(null), ...visible.map(([date, count, level]) => ({ date, count, level }))]
  const weeks: Cell[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

/** Month label at the first column of each month; drops a label that would collide with the next one. */
export function monthLabels(weeks: Cell[][]): { col: number; label: string }[] {
  const out: { col: number; label: string }[] = []
  let last = -1
  weeks.forEach((week, col) => {
    const first = week.find(Boolean)
    if (!first) return
    const month = Number(first.date.slice(5, 7)) - 1
    if (month !== last) out.push({ col, label: MONTHS[month] })
    last = month
  })
  return out.filter((m, i) => !out[i + 1] || out[i + 1].col - m.col >= 3)
}

const ordinal = (n: number) => {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] || 'th'
  return `${n}${s}`
}

/** GitHub's tooltip copy: "6 contributions on December 14th." */
export function describe(cell: { date: string; count: number }) {
  const [, m, d] = cell.date.split('-').map(Number)
  const what = cell.count === 0 ? 'No contributions' : `${cell.count} contribution${cell.count === 1 ? '' : 's'}`
  return `${what} on ${LONG[m - 1]} ${ordinal(d)}.`
}

/** '2026-09' becomes 'Sep 2026'. */
export const month = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
