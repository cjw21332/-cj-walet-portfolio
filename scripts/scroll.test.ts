// Where a scroll among the stops comes to rest. Stops rest at 1000, 2000 and 3000 on a 900 px screen.
import assert from 'node:assert/strict'
import { restingPlace } from '../src/lib/scroll.ts'
const at = (y: number, down = true) => restingPlace(y, [1000, 2000, 3000], down, 900)
assert.equal(at(100), 100, 'the opening view is left alone')
assert.equal(at(700), 1000, 'nearly at the first stop: settle on it')
assert.equal(at(1100), 2000, 'one wheel notch down goes to the next stop')
assert.equal(at(1900, false), 1000, 'one notch up goes back')
assert.equal(at(2030), 2000, 'a nudge does not skip a stop')
assert.equal(at(900, false), 900, 'going up from the first stop is free')
assert.equal(at(3200), 3200, 'after the last stop is free')
console.log('scroll ok')
