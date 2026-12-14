import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { Cell } from '../lib/calendar'

export type SkylineDay = NonNullable<Cell> & { col: number; row: number; band: number }

const GAP = 1.25
const COLS = 53
const BAND = 7 * GAP + 3 // depth of one year band plus the aisle between years
const UNIT = 0.42 // height per contribution
const FLAT = 0.08 // zero-contribution days stay as flat tiles

const ease = (t: number) => 1 - Math.pow(1 - t, 3)
const clamp = (t: number) => Math.min(1, Math.max(0, t))

function readColor(name: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/).map(Number)
  return new THREE.Color(v[0] / 255, v[1] / 255, v[2] / 255)
}
const palette = () => ({ ink: readColor('--ink'), rule: readColor('--rule'), accent: readColor('--accent') })

function Bars({ days, bands, animate, onHover }: { days: SkylineDay[]; bands: number; animate: boolean; onHover: (d: SkylineDay | null) => void }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const start = useRef<number | null>(null)
  const hovered = useRef<number | null>(null)
  const { invalidate } = useThree()
  const tmp = useMemo(() => new THREE.Object3D(), [])
  const [colors, setColors] = useState(palette)

  // Re-read the palette when the theme class changes.
  useEffect(() => {
    const obs = new MutationObserver(() => setColors(palette()))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => obs.disconnect()
  }, [])

  const paint = () => {
    const m = mesh.current
    if (!m) return
    days.forEach((d, i) => m.setColorAt(i, i === hovered.current ? colors.accent : d.count === 0 ? colors.rule : colors.ink))
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    invalidate()
  }
  useLayoutEffect(paint, [days, colors])

  const place = (progress: number) => {
    const m = mesh.current
    if (!m) return
    days.forEach((d, i) => {
      // Days rise in chronological order, so the build-up reads as the timeline it is.
      const local = animate ? ease(clamp(progress * 1.5 - (i / days.length) * 0.5)) : 1
      const h = (d.count ? FLAT + d.count * UNIT : FLAT) * Math.max(local, 0.001)
      tmp.position.set((d.col - COLS / 2) * GAP, h / 2, (d.band - (bands - 1) / 2) * BAND + (d.row - 3) * GAP)
      tmp.scale.set(1, h, 1)
      tmp.updateMatrix()
      m.setMatrixAt(i, tmp.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  }
  useLayoutEffect(() => place(animate ? 0 : 1), [days])

  useFrame(({ clock }) => {
    if (!animate) return
    if (start.current === null) start.current = clock.elapsedTime
    const p = (clock.elapsedTime - start.current) / 1.6
    if (p > 1.05) return
    place(p)
    invalidate()
  })

  const move = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (e.instanceId === hovered.current) return
    hovered.current = e.instanceId ?? null
    onHover(e.instanceId != null ? days[e.instanceId] : null)
    paint()
  }
  const leave = () => {
    hovered.current = null
    onHover(null)
    paint()
  }

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, days.length]} onPointerMove={move} onPointerOut={leave}>
      <boxGeometry args={[1, 1, 1]} />
      <meshLambertMaterial />
    </instancedMesh>
  )
}

function Fit() {
  const { camera, size, invalidate } = useThree()
  useLayoutEffect(() => {
    // Leave room on the left for the year labels.
    ;(camera as THREE.OrthographicCamera).zoom = size.width / ((COLS + 16) * GAP)
    camera.updateProjectionMatrix()
    invalidate()
  }, [size.width])
  return null
}

export default function Skyline({ days, years, interactive, animate, onHover }: {
  days: SkylineDay[]
  years: string[]
  interactive: boolean
  animate: boolean
  onHover: (d: SkylineDay | null) => void
}) {
  const bands = years.length
  return (
    <Canvas orthographic frameloop="demand" dpr={[1, 2]} camera={{ position: [28, 52, 88], near: -500, far: 500 }} gl={{ antialias: true, alpha: true }}>
      <Fit />
      <ambientLight intensity={1.5} />
      <directionalLight position={[-40, 80, 60]} intensity={1.7} />
      {/* Shifted right so the year labels on the left stay inside the frame. */}
      <group position={[4, 0, 0]}>
        <Bars days={days} bands={bands} animate={animate} onHover={onHover} />
        {years.map((y, band) => (
          <Html key={y} position={[(-COLS / 2 - 3.5) * GAP, 0, (band - (bands - 1) / 2) * BAND]} center zIndexRange={[1, 0]}>
            <span className="pointer-events-none font-mono text-[11px] text-muted">{y}</span>
          </Html>
        ))}
      </group>
      <OrbitControls enabled={interactive} enableZoom={false} enablePan={false} minPolarAngle={0.35} maxPolarAngle={1.3} rotateSpeed={0.6} />
    </Canvas>
  )
}
