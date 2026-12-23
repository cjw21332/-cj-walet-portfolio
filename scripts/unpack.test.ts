// The packed shapes must come back whole: every stop fills its box exactly and only points at corners it has.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { unpack } from '../src/scene/unpack.ts'

const { stops } = JSON.parse(readFileSync('src/scene/counter.json', 'utf8')) as { stops: { vertices: number; indices: number; wide: boolean }[] }
stops.forEach((s, i) => {
  const bytes = gunzipSync(readFileSync(`public/counter/stop${i}.bin`)), { position, index } = unpack(bytes, s)
  assert.equal(bytes.length, s.vertices * 10 + s.indices * 4, `stop ${i} has the wrong length`)
  for (let c = 0; c < 3; c++) { const axis = position.filter((_, n) => n % 4 === c); assert.deepEqual([axis.reduce((a, b) => Math.min(a, b)), axis.reduce((a, b) => Math.max(a, b))], [0, 65535], `stop ${i} does not fill its box`) }
  assert.equal(new Set(index).size, s.vertices, `stop ${i} has corners no triangle uses`)
  assert.equal(index.reduce((a, b) => Math.max(a, b)), s.vertices - 1, `stop ${i} points past its corners`)
})
console.log('shapes ok')
