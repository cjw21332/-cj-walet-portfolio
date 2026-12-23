import type { Day } from '../lib/calendar.ts'

/** One day of GitHub history, with its place in the skyline (weeks back from now) and in the calendar (column and row). */
export type TowerDay = {
  date: string; count: number; level: number
  /** Sunday is 0. */
  row: number
  /** Weeks before the latest week. */
  back: number
  year: string; col: number
  /** '2026-1' or '2026-2': phones stack half years so the calendar fits a tall screen. */
  half: string; halfCol: number
}

const DAY = 86_400_000
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`)
const column = (iso: string, start: string) => Math.floor(((utc(iso) - utc(start)) / DAY + new Date(utc(start)).getUTCDay()) / 7)

export function towerDays(byYear: Record<string, { days: Day[] }>, from: string, to: string): TowerDay[] {
  const days = Object.values(byYear).flatMap(y => y.days).filter(d => d[0] >= from && d[0] <= to).sort((a, b) => (a[0] < b[0] ? -1 : 1))
  if (!days.length) return []
  const last = utc(days[days.length - 1][0]), lastRow = new Date(last).getUTCDay()
  return days.map(([date, count, level]) => {
    const year = date.slice(0, 4), second = date.slice(5, 7) > '06'
    return {
      date, count, level, year, row: new Date(utc(date)).getUTCDay(), back: Math.floor(((last - utc(date)) / DAY + 6 - lastRow) / 7),
      col: column(date, `${year}-01-01`), half: `${year}-${second ? 2 : 1}`, halfCol: column(date, `${year}-${second ? '07' : '01'}-01`),
    }
  })
}
