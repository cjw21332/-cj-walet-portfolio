// node scripts/calendar.test.ts
import assert from 'node:assert/strict'
import { toWeeks, monthLabels, describe, type Day } from '../src/lib/calendar.ts'

const days: Day[] = []
for (let d = new Date('2025-01-01T00:00:00Z'); d.getUTCFullYear() === 2025; d.setUTCDate(d.getUTCDate() + 1))
  days.push([d.toISOString().slice(0, 10), d.getUTCDate() === 14 ? 3 : 0, d.getUTCDate() === 14 ? 2 : 0])

const weeks = toWeeks(days, '2025-12-31')
assert.equal(weeks[0].filter(c => c === null).length, 3) // Jan 1 2025 is a Wednesday
assert.equal(weeks[0][3]?.date, '2025-01-01')
assert.equal(weeks.length, 53)
assert.equal(weeks.flat().filter(Boolean).length, 365)
assert.equal(toWeeks(days, '2025-06-30').flat().at(-1)?.date, '2025-06-30') // future hidden
const labels = monthLabels(weeks)
assert.deepEqual(labels.map(l => l.label), ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])
assert.equal(describe({ date: '2025-12-14', count: 6 }), '6 contributions on December 14th.')
assert.equal(describe({ date: '2025-03-01', count: 1 }), '1 contribution on March 1st.')
assert.equal(describe({ date: '2025-03-11', count: 0 }), 'No contributions on March 11th.')
console.log('calendar ok')
