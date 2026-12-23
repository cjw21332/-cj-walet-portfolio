/** Reads what scene/pack.py wrote: columns x, y, z, u, v and the triangles, each as differences with the bytes split up. */
export function unpack(bytes: Uint8Array, { vertices, indices, wide }: { vertices: number; indices: number; wide: boolean }) {
  const position = new Uint16Array(vertices * 4), uv = new Uint16Array(vertices * 2), index = wide ? new Uint32Array(indices) : new Uint16Array(indices)
  let at = 0
  const column = (out: Uint16Array | Uint32Array, count: number, size: number, stride: number, offset: number) => {
    for (let i = 0, value = 0; i < count; i++) {
      let z = 0
      for (let k = 0; k < size; k++) z |= bytes[at + k * count + i] << (8 * k)
      out[i * stride + offset] = value += (z >>> 1) ^ -(z & 1)
    }
    at += count * size
  }
  for (let c = 0; c < 3; c++) column(position, vertices, 2, 4, c)
  for (let c = 0; c < 2; c++) column(uv, vertices, 2, 2, c)
  column(index, indices, 4, 1, 0)
  return { position, uv, index }
}
