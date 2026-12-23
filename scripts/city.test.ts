// node scripts/city.test.ts
import assert from 'node:assert/strict'
import { towerDays } from '../src/scene/city.ts'
import type { Day } from '../src/lib/calendar.ts'

const year = (y: number): Day[] => { const out: Day[] = []; for (let d = new Date(Date.UTC(y, 0, 1)); d.getUTCFullYear() === y; d.setUTCDate(d.getUTCDate() + 1)) out.push([d.toISOString().slice(0, 10), 0, 0]); return out }
const days = towerDays({ '2025': { days: year(2025) }, '2024': { days: year(2024) } }, '2024-11-05', '2025-12-17')
assert.equal(days.length, 26 + 31 + 351) // 5 to 30 Nov, December, then 17 Dec is day 351
assert.equal(days[0].date, '2024-11-05')
const at = (iso: string) => days.find(d => d.date === iso)!
assert.deepEqual([at('2025-12-17').back, at('2025-12-17').row], [0, 3]) // a Wednesday, in the latest week
assert.equal(at('2025-12-14').back, 0) // Sunday of the same week
assert.equal(at('2025-12-13').back, 1) // the Saturday before
assert.deepEqual([at('2025-01-01').col, at('2025-01-04').col, at('2025-01-05').col], [0, 0, 1])
assert.deepEqual([at('2025-06-30').half, at('2025-07-01').half, at('2025-07-01').halfCol, at('2025-07-06').halfCol], ['2025-1', '2025-2', 0, 1])
assert.deepEqual(towerDays({}, '2024-01-01', '2024-02-01'), [])
console.log('city ok')
