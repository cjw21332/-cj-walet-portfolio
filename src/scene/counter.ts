import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DoubleSide, InstancedBufferAttribute,
  InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Mesh, PerspectiveCamera, PlaneGeometry, Points,
  Scene, ShaderMaterial, Sphere, SphereGeometry, Texture, Vector2, Vector3, WebGLRenderer,
} from 'three'
import data from './counter.json'
import { unpack } from './unpack'
import type { TowerDay } from './city'

export type Theme = 'night' | 'day'
export type Hit = { kind: 'screen'; stop: number } | { kind: 'day'; day: TowerDay; x: number; y: number } | null
type Shot = { eye: Vector3; look: Vector3; fov: number }
type Options = { days: TowerDay[]; theme: Theme; still?: boolean; seasonal?: boolean; onReady: () => void; onLost: () => void }

const file = (name: string) => `/counter/${name}?v=${data.version}` // cached for good, so every bake needs its own address
const CITY = 9 // view number of the calendar
const PITCH = 2.4

// Every image is already display-referred (tone mapped in Blender), so shaders pass colours straight through.
const ENV = /* glsl */ `
  uniform sampler2D tEnvN, tEnvD; uniform float uDay;
  vec3 env(vec3 d) {
    d = normalize(d); vec2 p = vec2(atan(d.x, -d.z) * 0.15915494 + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) * 0.31830989); // images are stored top row first
    return mix(texture2D(tEnvN, p).rgb, texture2D(tEnvD, p).rgb, uDay);
  }
  float grain(vec2 p) { return (fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; }`

const STOP_V = /* glsl */ `
  uniform vec3 uMin, uSize; varying vec2 vUv; varying vec3 vW;
  void main() { vW = uMin + position * uSize; vUv = vec2(uv.x, 1.0 - uv.y); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`
const STOP_F = /* glsl */ `
  uniform sampler2D tOn, tOff, tDay; uniform float uLit, uIn; varying vec2 vUv; varying vec3 vW;
  ${ENV}
  void main() {
    vec3 c = mix(texture2D(tOff, vUv).rgb, texture2D(tOn, vUv).rgb, uLit);
    if (uDay > 0.0) c = mix(c, texture2D(tDay, vUv).rgb, uDay);
    vec3 e = env(vW - cameraPosition);
    float away = step(vW.y, 0.003) * smoothstep(0.3, 1.05, vW.z); // the floor strip melts into the panorama
    gl_FragColor = vec4(mix(e, c, uIn * (1.0 - away)) + grain(gl_FragCoord.xy), 1.0);
  }`

const SKY_V = /* glsl */ `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`
const SKY_F = /* glsl */ `varying vec3 vD; ${ENV} void main() { gl_FragColor = vec4(env(vD) + grain(gl_FragCoord.xy), 1.0); }`

// The land under the city, coloured as it looks from the counter so it meets the sky without a seam.
const LAND_V = /* glsl */ `varying vec3 vW; void main() { vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`
const LAND_F = /* glsl */ `varying vec3 vW; ${ENV} void main() { gl_FragColor = vec4(env(vW - vec3(cameraPosition.x, 1.32, 1.7)) + grain(gl_FragCoord.xy), 1.0); }`

const TOWER_V = /* glsl */ `
  attribute vec4 aPlace; // city x, city z, calendar x, calendar z
  attribute vec3 aData;  // contributions, random, GitHub level
  uniform float uFold, uHover; varying vec3 vN, vP, vS; varying vec4 vI; varying float vF;
  void main() {
    float f = clamp(uFold * 1.7 - (aPlace.x + 24.0) / 40.0 * 0.7, 0.0, 1.0); f = f * f * (3.0 - 2.0 * f);
    float c = aData.x, r = aData.y;
    float tall = c > 0.0 ? 0.5 + 0.52 * sqrt(c) + 0.05 * r : 0.1 + 0.16 * r * r;
    float low = c > 0.0 ? 0.16 + 0.34 * sqrt(c) : 0.035;
    vS = mix(vec3(c > 0.0 ? 0.19 : 0.22, tall, 0.36), vec3(0.225, low, 0.255), f);
    vec2 at = mix(aPlace.xy, aPlace.zw, f); float hop = sin(f * 3.14159) * (0.5 + r) * 0.9;
    vP = position + vec3(0.5); vN = normal; vF = f; vI = vec4(aData, abs(float(gl_InstanceID) - uHover) < 0.5 ? 1.0 : 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(position.x * vS.x + at.x, vP.y * vS.y - 0.4 + hop, position.z * vS.z + at.y, 1.0);
  }`
const TOWER_F = /* glsl */ `
  uniform float uDay, uTime; varying vec3 vN, vP, vS; varying vec4 vI; varying float vF;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  void main() {
    float side = abs(vN.x), top = max(vN.y, 0.0);
    vec3 night = mix(vec3(0.050, 0.110, 0.290), vec3(0.030, 0.070, 0.215), side); night = mix(night, vec3(0.115, 0.205, 0.480), top);
    vec3 day = mix(vec3(0.640, 0.760, 0.950), vec3(0.540, 0.675, 0.905), side); day = mix(day, vec3(0.820, 0.890, 0.990), top);
    if (vI.x > 0.0) {
      vec2 m = vec2(side > 0.5 ? vP.z * vS.z : vP.x * vS.x, vP.y * vS.y), g = vec2(0.047, 0.07), id = floor(m / g), q = fract(m / g);
      float h = hash(id + vI.y * 91.0), on = step(0.42, h) * (1.0 - top) * step(0.16, q.x) * step(q.x, 0.84) * step(0.2, q.y) * step(q.y, 0.8);
      on *= 0.82 + 0.18 * sin(uTime * (0.4 + h) + h * 40.0);
      night = mix(night, mix(vec3(1.0, 0.80, 0.52), vec3(0.82, 0.88, 1.0), step(0.93, h)), on * (1.0 - vF) * 0.92);
      day = mix(day, day * 0.86, on * (1.0 - vF));
    }
    // Folded into the calendar, colour carries GitHub's four levels.
    vec3 lo = mix(vec3(0.150, 0.270, 0.640), vec3(0.560, 0.700, 0.960), uDay), hi = mix(vec3(0.830, 0.900, 1.0), vec3(0.090, 0.260, 0.820), uDay);
    vec3 level = vI.x > 0.0 ? mix(lo, hi, (vI.z - 1.0) / 3.0) * (0.72 + 0.28 * top + 0.1 * vP.y) : mix(vec3(0.095, 0.170, 0.410), vec3(0.800, 0.870, 0.975), uDay) * (0.85 + 0.15 * top);
    vec3 c = mix(mix(night, day, uDay), level, vF);
    gl_FragColor = vec4(mix(c, vec3(1.0, 0.77, 0.42) * (0.8 + 0.2 * top), vI.w), 1.0);
  }`

const SCREEN_V = /* glsl */ `varying vec2 vUv; void main() { vUv = vec2(uv.x, 1.0 - uv.y); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`
const SCREEN_F = /* glsl */ `
  uniform sampler2D tA, tB; uniform float uMix, uIn, uDay; varying vec2 vUv;
  void main() {
    vec3 c = mix(texture2D(tA, vUv).rgb, texture2D(tB, vUv).rgb, uMix);
    float glass = smoothstep(0.35, 1.0, vUv.x * 0.5 + (1.0 - vUv.y) * 0.75) * mix(0.02, 0.06, uDay);
    gl_FragColor = vec4(mix(vec3(0.07, 0.09, 0.15), c * mix(0.93, 0.96, uDay) + glass, uIn), 1.0);
  }`

// Headlights between the counter and the city, beacons on the tallest towers, and steam over the coffee.
const DOT_V = /* glsl */ `
  attribute vec4 aDot; uniform float uTime, uScale; varying vec4 vC;
  void main() {
    vec3 p = position; float a = 1.0;
    if (aDot.w < 1.5) { p.x = mod(position.x + (aDot.w < 0.5 ? uTime : -uTime) * aDot.x + 32.0, 44.0) - 32.0; a = smoothstep(-32.0, -28.0, p.x) * smoothstep(12.0, 8.0, p.x); }
    else a = 0.25 + 0.75 * pow(0.5 + 0.5 * sin(uTime * 1.6 + aDot.x * 6.0), 6.0);
    vC = vec4(aDot.w < 0.5 ? vec3(1.0, 0.93, 0.78) : vec3(1.0, 0.27, 0.2), a);
    vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = aDot.y * uScale / -v.z;
  }`
const DOT_F = /* glsl */ `uniform float uDay, uFold; varying vec4 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC.rgb, vC.a * pow(max(0.0, 1.0 - d), 1.6) * (1.0 - uDay * 0.85) * (1.0 - uFold)); }`
const STEAM_V = /* glsl */ `uniform vec3 uAt; varying vec2 vUv; void main() { vUv = uv; vec4 v = viewMatrix * vec4(uAt, 1.0); v.xy += position.xy; gl_Position = projectionMatrix * v; }`
const STEAM_F = /* glsl */ `
  uniform float uTime, uDay, uLit; varying vec2 vUv;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0)), f.x), f.y); }
  void main() {
    vec2 p = vUv; p.x += (n(vec2(p.y * 2.4 - uTime * 0.35, 3.0)) - 0.5) * 0.7 * p.y;
    float w = n(vec2(p.x * 5.0, p.y * 3.2 - uTime * 0.5)) * n(vec2(p.x * 9.0 + 4.0, p.y * 5.0 - uTime * 0.8));
    float a = w * smoothstep(0.42, 0.0, abs(p.x - 0.5)) * smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
    gl_FragColor = vec4(vec3(1.0, 0.96, 0.9), a * mix(0.62, 0.4, uDay) * (0.35 + 0.65 * uLit));
  }`

// Paper star lanterns along the window, hung from September to January.
const STAR_V = /* glsl */ `attribute vec4 aStar; varying vec3 vP; varying float vK; void main() { vP = position; vK = aStar.w; gl_Position = projectionMatrix * viewMatrix * vec4(position + aStar.xyz, 1.0); }`
const STAR_F = /* glsl */ `
  uniform float uTime, uDay, uIn; varying vec3 vP; varying float vK;
  void main() {
    float r = length(vP.xy) / 0.17, a = atan(vP.y, vP.x), seg = floor((a + 3.14159) / 0.6283185 + 0.5), pulse = 0.5 + 0.5 * sin(uTime * 1.3 - r * 4.0 + vK * 1.9);
    vec3 warm = vec3(1.0, 0.80, 0.42), c = mod(seg, 2.0) < 1.0 ? mix(vec3(0.95, 0.25, 0.22), warm, pulse) : mix(vec3(0.16, 0.62, 0.42), warm, 1.0 - pulse);
    c = mix(c, vec3(1.0, 0.95, 0.80), smoothstep(0.42, 0.0, r)); c *= mix(0.86 + 0.24 * pulse, 0.78, uDay) * (0.82 + 10.0 * max(0.0, vP.z));
    gl_FragColor = vec4(c, uIn);
  }`

const LABEL_V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
const LABEL_F = 'uniform sampler2D tMap; uniform float uFold, uDay; varying vec2 vUv; void main() { gl_FragColor = vec4(mix(vec3(0.80, 0.87, 1.0), vec3(0.09, 0.17, 0.38), uDay), texture2D(tMap, vUv).a * smoothstep(0.75, 1.0, uFold)); }'

const pixel = (r: number, g: number, b: number) => { const t = new DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t as Texture }
const v3 = (a: number[]) => new Vector3(a[0], a[1], a[2])
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (6 * t - 15) + 10) }
const chance = (n: number) => Math.abs(Math.sin(n) * 43758.5453) % 1
const height = (count: number, r: number) => (count ? 0.5 + 0.52 * Math.sqrt(count) + 0.05 * r : 0.1 + 0.16 * r * r)
const lowHeight = (count: number) => (count ? 0.16 + 0.34 * Math.sqrt(count) : 0.05)

export function createCounter(canvas: HTMLCanvasElement, { days, theme, still = false, seasonal = false, onReady, onLost }: Options) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, stencil: false })
  renderer.outputColorSpace = LinearSRGBColorSpace
  renderer.setClearColor(new Color(theme === 'night' ? '#1b4fb4' : '#a9c4ea'), 1)
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const small = Math.min(innerWidth, innerHeight) < 700 // phones get half-size textures
  const near = small ? '-m' : '', narrow = innerWidth < 700 ? '-m' : ''

  const scene = new Scene()
  const camera = new PerspectiveCamera(40, 1, 0.05, 900)
  const shared = { tEnvN: { value: pixel(27, 79, 180) }, tEnvD: { value: pixel(169, 196, 234) }, uDay: { value: theme === 'day' ? 1 : 0 }, uTime: { value: 0 }, uFold: { value: 0 } }

  let dead = false, dirty = true, raf = 0, last = 0, drawn = 0, stirred = 0, awake = true, ready = false
  let target = 0, now = 0, closing = 0, tall = false, wantDay = shared.uDay.value, hover = -1, opened = -1
  const mouse = new Vector2(), drift = new Vector2()

  // ---------- loading, nearest first ----------
  let busy = 0
  const queue: { p: () => number; run: () => Promise<void> }[] = []
  const pump = () => {
    while (busy < 4 && queue.length && !dead) {
      queue.sort((a, b) => a.p() - b.p()); busy++
      queue.shift()!.run().catch(() => {}).finally(() => { busy--; dirty = true; pump() })
    }
  }
  /** Phones drop requests: try four times over about seven seconds. */
  const get = async (name: string) => {
    for (let i = 0; ; i++) {
      try { const res = await fetch(file(name)); if (res.ok) return res; throw new Error(name) } catch (e) { if (i === 3 || dead) throw e; await new Promise(f => setTimeout(f, 500 * 3 ** i)) }
    }
  }
  const image = async (name: string, mip = true) => {
    const blob = await (await get(name)).blob()
    const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(e => { if (!dead) onLost(); throw e }) // a browser that cannot read AVIF keeps the stills
    const t = new Texture(bmp as unknown as HTMLImageElement); t.flipY = false; t.generateMipmaps = mip
    t.minFilter = mip ? LinearMipmapLinearFilter : LinearFilter; t.magFilter = LinearFilter; if (mip) t.anisotropy = aniso
    t.needsUpdate = true; t.onUpdate = () => bmp.close()
    if (dead) t.dispose()
    else renderer.initTexture(t)
    return t
  }

  // ---------- the counter ----------
  const blank = pixel(20, 44, 110)
  const stops = data.stops.map((s, i) => ({
    i, s, set: { night: 'none', off: 'none', day: 'none' }, tex: {} as Partial<Record<Kind, Texture>>, mesh: null as Mesh | null, shown: 0, lit: 0,
    mat: new ShaderMaterial({
      vertexShader: STOP_V, fragmentShader: STOP_F, side: DoubleSide,
      uniforms: { ...shared, uMin: { value: v3(s.min) }, uSize: { value: v3(s.size) }, tOn: { value: blank }, tOff: { value: blank }, tDay: { value: blank }, uLit: { value: 0 }, uIn: { value: 0 } },
    }),
  }))
  type Stop = (typeof stops)[number]
  type Kind = 'night' | 'off' | 'day'
  const SLOT = { night: 'tOn', off: 'tOff', day: 'tDay' } as const
  const distance = (i: number) => Math.abs(i - (target >= CITY - 0.4 ? 8 : Math.max(0, target)))

  const setTexture = (st: Stop, kind: Kind, size: string) => {
    if (st.set[kind] === size || (st.set[kind] === near && size === '-s')) return
    const before = st.set[kind]; st.set[kind] = size
    queue.push({ p: () => distance(st.i) + (size === '-s' ? 0 : 3.5), run: async () => {
      try {
        const t = await image(`stop${st.i}-${kind}${kind === 'off' && !size ? '-m' : size}.avif`)
        st.tex[kind]?.dispose(); st.tex[kind] = t; st.mat.uniforms[SLOT[kind]].value = t
      } catch (e) { st.set[kind] = before; throw e }
    } })
  }
  const loadMesh = (st: Stop) => queue.push({ p: () => distance(st.i) - 0.5, run: async () => {
    const res = await get(`stop${st.i}.bin`).catch(e => { if (!dead) onLost(); throw e }) // a counter with a hole in it is worse than the stills
    const shape = unpack(new Uint8Array(await new Response(res.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), st.s), g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(shape.position, 4, true)); g.setAttribute('uv', new BufferAttribute(shape.uv, 2, true)); g.setIndex(new BufferAttribute(shape.index, 1))
    const half = v3(st.s.size).multiplyScalar(0.5); g.boundingSphere = new Sphere(v3(st.s.min).add(half), half.length())
    if (dead) return g.dispose()
    st.mesh = new Mesh(g, st.mat); st.mesh.visible = false; scene.add(st.mesh)
  } })
  const plan = () => {
    const kinds: Kind[] = wantDay ? ['day'] : ['night', 'off']
    for (const st of stops) for (const k of kinds) { setTexture(st, k, '-s'); if (distance(st.i) < 1.3 && !(small && k === 'off' && st.i > 1)) setTexture(st, k, near) } // on phones an unlit stop is only seen up close from the opening view
    pump()
  }

  // ---------- displays ----------
  const displays = data.screens.map((s, i) => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(s.corners.flat()), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3])
    const mat = new ShaderMaterial({ vertexShader: SCREEN_V, fragmentShader: SCREEN_F, uniforms: { ...shared, tA: { value: blank }, tB: { value: blank }, uMix: { value: 0 }, uIn: { value: 0 } } })
    const mesh = new Mesh(g, mat); mesh.visible = false; scene.add(mesh)
    return { stop: i + 1, total: s.captures.length, mat, mesh, pages: [] as Texture[], asked: 0, page: 0, timer: 0, shown: 0 }
  })
  const ask = (d: (typeof displays)[number], upTo: number) => {
    while (d.asked < Math.min(upTo, d.total)) {
      const n = d.asked++
      queue.push({ p: () => distance(d.stop) + 0.4 + n * 2, run: async () => { const t = await image(`screen-${d.stop}-${n + 1}${narrow}.avif`); d.pages[n] = t; if (!n) { d.mat.uniforms.tA.value = t; d.mesh.visible = true } } })
    }
  }

  // ---------- sky and land ----------
  const add = <T extends Mesh | Points>(m: T, order = 0) => { m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m }
  add(new Mesh(new SphereGeometry(1, 24, 48), new ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, uniforms: shared, side: BackSide, depthWrite: false })), 5) // drawn last, only where nothing else is
  add(new Mesh(new PlaneGeometry(1400, 700).rotateX(-Math.PI / 2).translate(0, -0.4, -350.8), new ShaderMaterial({ vertexShader: LAND_V, fragmentShader: LAND_F, uniforms: shared })))

  // ---------- the city ----------
  const box = new BoxGeometry(1, 1, 1), city = new InstancedBufferGeometry(); city.index = box.index; city.setAttribute('position', box.attributes.position); city.setAttribute('normal', box.attributes.normal); city.instanceCount = days.length
  const place = new Float32Array(days.length * 4), info = new Float32Array(days.length * 3), cityX = (d: TowerDay) => 4.4 - d.back * 0.25, cityZ = (d: TowerDay) => -(13 + (6 - d.row) * 0.56)
  days.forEach((d, i) => info.set([d.count, chance(i * 12.9898), d.level], i * 3))
  city.setAttribute('aPlace', new InstancedBufferAttribute(place, 4)); city.setAttribute('aData', new InstancedBufferAttribute(info, 3))
  const towerMat = new ShaderMaterial({ vertexShader: TOWER_V, fragmentShader: TOWER_F, uniforms: { ...shared, uHover: { value: -1 } } })
  add(new Mesh(city, towerMat))

  const CX = -9.6, CZ = -13.4
  const labels: Mesh<PlaneGeometry, ShaderMaterial>[] = []
  function layoutCalendar() {
    const key = (d: TowerDay) => (tall ? d.half : d.year), bands = [...new Set(days.map(key))].sort().reverse(), cols = tall ? 27 : 53, step = 0.27, row = 0.3, gap = tall ? 1 : 0.85
    days.forEach((d, i) => place.set([cityX(d), cityZ(d), CX + ((tall ? d.halfCol : d.col) - (cols - 1) / 2) * step, CZ - bands.indexOf(key(d)) * (7 * row + gap) - (6 - d.row) * row], i * 4))
    city.attributes.aPlace.needsUpdate = true
    labels.splice(0).forEach(m => { scene.remove(m); m.material.uniforms.tMap.value.dispose(); m.material.dispose(); m.geometry.dispose() })
    bands.forEach((b, n) => {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96
      const c = cv.getContext('2d')!; c.font = '700 60px Overpass, Arial, sans-serif'; c.fillStyle = '#fff'; c.textBaseline = 'middle'
      c.fillText(tall ? `${b.endsWith('1') ? 'Jan to Jun' : 'Jul to Dec'} ${b.slice(0, 4)}` : b, 4, 52)
      const tex = new CanvasTexture(cv); tex.anisotropy = aniso
      const m = new Mesh(new PlaneGeometry(3.2, 0.6).rotateX(-Math.PI / 2), new ShaderMaterial({ vertexShader: LABEL_V, fragmentShader: LABEL_F, uniforms: { ...shared, tMap: { value: tex } }, transparent: true, depthWrite: false }))
      m.position.set(CX - (cols / 2) * step + 1.6, -0.38, CZ - n * (7 * row + gap) - 7 * row - 0.12); labels.push(add(m, 6))
    })
    dirty = true
  }

  // ---------- small life ----------
  const dots: number[] = [], dotInfo: number[] = []
  for (let i = 0; i < 46; i++) { const r = (k: number) => chance(i * 78.233 + k * 37.719); dots.push(r(1) * 44 - 32, -0.33, i % 2 ? -11.9 : -11.4); dotInfo.push(0.5 + r(2) * 0.5, 0.05 + r(3) * 0.03, 0, i % 2) }
  days.map((d, i) => ({ d, i })).sort((a, b) => b.d.count - a.d.count).slice(0, 7).forEach(({ d, i }) => { dots.push(cityX(d), height(d.count, info[i * 3 + 1]) - 0.36, cityZ(d)); dotInfo.push(i % 7, 0.11, 0, 2) })
  const dotGeo = new BufferGeometry(); dotGeo.setAttribute('position', new BufferAttribute(new Float32Array(dots), 3)); dotGeo.setAttribute('aDot', new BufferAttribute(new Float32Array(dotInfo), 4))
  const dotMat = new ShaderMaterial({ vertexShader: DOT_V, fragmentShader: DOT_F, uniforms: { ...shared, uScale: { value: 1000 } }, transparent: true, depthWrite: false, blending: AdditiveBlending })
  add(new Points(dotGeo, dotMat), 7)

  const steam = [[-0.1, 0.13], [-0.27, 0.2]].map(([x, y]) => add(new Mesh(new PlaneGeometry(0.085, 0.17).translate(0, 0.085, 0), new ShaderMaterial({
    vertexShader: STEAM_V, fragmentShader: STEAM_F, uniforms: { ...shared, uAt: { value: new Vector3(-7 * PITCH + x, 0.972, -y) }, uLit: stops[8].mat.uniforms.uLit }, transparent: true, depthWrite: false,
  })), 8))

  const starIn = { value: 0 }
  if (seasonal) {
    const g = new InstancedBufferGeometry(), p: number[] = [], at: number[] = []
    const tip = (k: number) => { const a = Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 0.074 : 0.17; return [r * Math.cos(a), r * Math.sin(a), 0] }
    for (let i = 0; i < 10; i++) p.push(0, 0, 0.024, ...tip(i), ...tip(i + 1))
    for (const s of [-1, 1]) p.push(s * 0.1, -0.13, 0, s * 0.135, -0.33, 0, s * 0.105, -0.33, 0) // paper tails
    for (let i = 0; i < 9; i++) at.push(PITCH * (1 - i) - 1.2, 2.2, -0.6, i)
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('aStar', new InstancedBufferAttribute(new Float32Array(at), 4)); g.instanceCount = 9
    add(new Mesh(g, new ShaderMaterial({ vertexShader: STAR_V, fragmentShader: STAR_F, uniforms: { ...shared, uIn: starIn }, transparent: true, side: DoubleSide })), 6)
  }

  // ---------- camera ----------
  const views = data.views as Record<string, Record<'wide' | 'tall', { eye: number[]; look: number[]; fov: number }>>
  const shot = (n: number): Shot => {
    if (n === CITY) return tall
      ? { eye: new Vector3(CX, 15.5, -5.5), look: new Vector3(CX, -0.6, -18.3), fov: 46 }
      : { eye: new Vector3(CX, 9.6, -4.2), look: new Vector3(CX, -0.6, -18.4), fov: 41 }
    const v = views[n ? String(n) : 'hero'][tall ? 'tall' : 'wide']
    return { eye: v3(v.eye), look: v3(v.look), fov: v.fov }
  }
  let shots: Shot[] = []
  const eye = new Vector3(), look = new Vector3()
  let pan = 0 // on squarer windows the opening view slides over so the OPEN sign stays whole
  function aim() {
    const t = Math.min(CITY, Math.max(0, now)), i = Math.min(CITY - 1, Math.floor(t)), a = shots[i], b = shots[i + 1], f = t - i, s = smooth(f), arc = Math.sin(Math.PI * s)
    eye.lerpVectors(a.eye, b.eye, s); look.lerpVectors(a.look, b.look, s)
    if (i > 0 && i < CITY - 1) eye.z += arc * 0.42 // ease back between stops so the next one enters the frame
    if (i === CITY - 1) { eye.y += arc * 1.6; look.z = a.look.z + (b.look.z - a.look.z) * smooth(f * 1.7) }
    const slack = now < CITY - 0.5 ? 1 : 6
    eye.x += drift.x * 0.05 * slack; eye.y -= drift.y * 0.03 * slack
    camera.position.copy(eye); camera.fov = a.fov + (b.fov - a.fov) * s; camera.lookAt(look)
    const w = canvas.clientWidth, h = canvas.clientHeight
    camera.setViewOffset(w, h, pan * (1 - Math.min(1, t)), (tall ? -0.15 : -0.09) * h * Math.max(0, t - CITY + 1), w, h) // the calendar sits lower, clear of the words
    camera.updateMatrixWorld()
    shared.uFold.value = smooth((t - 8.42) / 0.58)
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 1.75)); renderer.setSize(w, h, false); camera.aspect = w / h
    const was = tall; tall = w / h < 1; pan = tall ? 0 : Math.max(0, 0.36 * (1.6 * innerHeight - innerWidth)); // same sum as --pan in index.css
    if (was !== tall || !shots.length) { shots = Array.from({ length: CITY + 1 }, (_, n) => shot(n)); layoutCalendar() }
    dotMat.uniforms.uScale.value = h * renderer.getPixelRatio() * 1.2; dirty = true; wake()
  }

  // ---------- the loop: runs only while something moves ----------
  function frame(time: number) {
    raf = 0; if (dead || !awake) return
    const dt = Math.min(0.05, (time - last) / 1000 || 0.016); last = time
    let moving = dirty; dirty = false
    const step = (v: number, to: number, rate: number) => {
      const n = still || Math.abs(to - v) < 0.0005 ? to : v + (to - v) * (1 - Math.exp(-dt * rate))
      if (n !== v) moving = true
      return n
    }
    now = step(now, target, 7); drift.x = step(drift.x, mouse.x, 3); drift.y = step(drift.y, mouse.y, 3)
    // The light only changes once every stop in view has the pictures for it.
    const set = wantDay ? 'day' : 'night', canTurn = stops.every(s => s.tex[set] || (target > 0.55 && distance(s.i) > 2))
    if (canTurn) shared.uDay.value = step(shared.uDay.value, wantDay, 3.2)
    if (opened >= 0) opened += dt
    for (const st of stops) {
      const loaded = st.mesh && (st.tex.day || (st.tex.night && st.tex.off))
      if (st.mesh) st.mesh.visible = !!loaded
      st.shown = st.mat.uniforms.uIn.value = step(st.shown, loaded ? 1 : 0, 4)
      // Lamps come on one after another when the page opens; after that the stop you are at is the bright one.
      const turn = still || opened > 0.25 + st.i * 0.13, focus = target < 0.55 ? 1 : target > CITY - 0.6 ? 0.55 : Math.abs(st.i - target) < 0.62 ? 1 : 0.34
      st.lit = st.mat.uniforms.uLit.value = step(st.lit, ready && turn && closing * 12 < 11.5 - st.i ? focus : 0, 5)
    }
    if (moving) stirred = time
    for (const d of displays) {
      const u = d.mat.uniforms, here = Math.abs(d.stop - target) < 0.45
      if (d.mesh.visible) d.shown = u.uIn.value = step(d.shown, 1, 3)
      if (here) { ask(d, 3); pump() }
      if (!here || still || d.pages.length < d.total || d.pages.includes(undefined as never)) continue
      d.timer += dt
      if (d.timer > 3.4) {
        const next = (d.page + 1) % d.total; u.tB.value = d.pages[next]; u.uMix.value = Math.min(1, u.uMix.value + dt * 2.2); moving = true
        if (u.uMix.value >= 1) { d.page = next; u.tA.value = d.pages[next]; u.uMix.value = 0; d.timer = 0 }
      }
    }
    starIn.value = stops[1].shown
    steam.forEach(m => { m.visible = !still && Math.abs(target - 8) < 0.9 && stops[8].shown > 0.9 })
    // Small movements (windows, cars, steam) do not need 60 frames a second, and stop when nobody has touched the page for a while.
    const ambient = !still && ready && time - stirred < 20_000
    if (moving || (ambient && time - drawn > 32)) { if (!still) shared.uTime.value = (time / 1000) % 1000; aim(); renderer.render(scene, camera); drawn = time }
    if (moving || ambient || queue.length || busy) wake()
  }
  function wake() { if (!raf && awake && !dead) raf = requestAnimationFrame(frame) }

  // ---------- pointing at things ----------
  const ray = new Vector3(), a0 = new Vector3(), a1 = new Vector3(), a2 = new Vector3(), nrm = new Vector3(), hit = new Vector3()
  const setHover = (i: number) => { if (i !== hover) { hover = i; towerMat.uniforms.uHover.value = i; dirty = true; wake() } }
  function pick(px: number, py: number): Hit {
    const r = canvas.getBoundingClientRect(), o = camera.position
    ray.set(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2, 0.5).unproject(camera).sub(o).normalize()
    if (now > CITY - 0.06) {
      let best = Infinity, found = -1
      days.forEach((d, i) => { // slab test against each tower of the calendar
        const x = place[i * 4 + 2], z = place[i * 4 + 3], tx = (x - o.x) / ray.x, dx = Math.abs(0.135 / ray.x), tz = (z - o.z) / ray.z, dz = Math.abs(0.15 / ray.z), y1 = (-0.4 - o.y) / ray.y, y2 = (lowHeight(d.count) - 0.4 - o.y) / ray.y
        const lo = Math.max(tx - dx, tz - dz, Math.min(y1, y2)), hi = Math.min(tx + dx, tz + dz, Math.max(y1, y2))
        if (hi >= lo && lo > 0 && lo < best) { best = lo; found = i }
      })
      setHover(found); if (found < 0) return null
      hit.set(place[found * 4 + 2], lowHeight(days[found].count) - 0.4, place[found * 4 + 3]).project(camera)
      return { kind: 'day', day: days[found], x: r.left + ((hit.x + 1) / 2) * r.width, y: r.top + ((1 - hit.y) / 2) * r.height }
    }
    setHover(-1)
    for (const [i, s] of data.screens.entries()) {
      if (Math.abs(now - (i + 1)) > 0.5) continue
      a0.fromArray(s.corners[0]); a1.fromArray(s.corners[1]).sub(a0); a2.fromArray(s.corners[3]).sub(a0); nrm.crossVectors(a1, a2)
      const t = hit.copy(a0).sub(o).dot(nrm) / ray.dot(nrm); if (!(t > 0)) continue
      hit.copy(o).addScaledVector(ray, t).sub(a0); const u = hit.dot(a1) / a1.lengthSq(), v = hit.dot(a2) / a2.lengthSq()
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1) return { kind: 'screen', stop: i + 1 }
    }
    return null
  }

  // ---------- start ----------
  const lost = (e: Event) => { e.preventDefault(); onLost() }
  canvas.addEventListener('webglcontextlost', lost)
  resize(); document.fonts?.load('700 60px Overpass').then(() => !dead && layoutCalendar()).catch(() => {})
  stops.forEach(loadMesh); displays.forEach(d => ask(d, 1)); plan()
  Promise.all([image('env-night.png', false), image('env-day.png', false)]).then(([n, d]) => { shared.tEnvN.value = n; shared.tEnvD.value = d; dirty = true; wake() }).catch(onLost)
  const since = performance.now(), began = setInterval(() => {
    const first = stops.slice(0, 4)
    if (first.every(s => s.mesh && (wantDay ? s.tex.day : s.tex.night && s.tex.off))) {
      clearInterval(began); ready = true; opened = 0; first.forEach(s => { s.shown = 1 }); dirty = true; wake(); onReady()
    } else if (performance.now() - since > 45_000) { clearInterval(began); onLost() } // too slow to be worth it: keep the stills
  }, 60)

  return {
    /** 0 is the opening view, 1 to 8 are the stops, 9 is the calendar. */
    setView(v: number, jump = false) { if (v === target && !jump) return; target = v; if (jump || still) now = v; dirty = true; plan(); wake() },
    /** Closing time: 0 to 1 switches the lamps off, far end first. */
    setClosing(p: number) { if (p !== closing) { closing = p; dirty = true; wake() } },
    setTheme(t: Theme) { wantDay = t === 'day' ? 1 : 0; plan(); dirty = true; wake() },
    setAwake(on: boolean) { if (awake === on) return; awake = on; last = performance.now(); if (on) { dirty = true; wake() } },
    pointer(x: number, y: number) { if (!still) { mouse.set(x, y); dirty = true; wake() } },
    pick, resize,
    dispose() {
      dead = true; cancelAnimationFrame(raf); clearInterval(began); queue.length = 0; canvas.removeEventListener('webglcontextlost', lost)
      scene.traverse(o => { const m = o as Mesh<BufferGeometry, ShaderMaterial>; m.geometry?.dispose(); m.material?.dispose?.() })
      stops.forEach(s => Object.values(s.tex).forEach(t => t?.dispose())); displays.forEach(d => d.pages.forEach(t => t?.dispose())); renderer.dispose()
    },
  }
}
export type Counter = ReturnType<typeof createCounter>
