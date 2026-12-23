import { useEffect, useRef, useState } from 'react'
import snapshot from '../data/contributions.json'
import { projects } from '../data/content'
import type { Day } from '../lib/calendar'
import { onScroll, reducedMotion, scrollPos, scrollToId, startSmoothScroll } from '../lib/scroll'
import type { Counter } from '../scene/counter'
import { towerDays } from '../scene/city'

const snap = snapshot as unknown as { generatedAt: string; byYear: Record<string, { days: Day[] }> }
export const history = towerDays(snap.byYear, '2024-11-05', snap.generatedAt.slice(0, 10))
const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Phones on data saver, very small devices and software rendering keep the still pictures. */
function capable() {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number }
  if (nav.connection?.saveData || (nav.deviceMemory ?? 4) < 2 || !('DecompressionStream' in window) || !('createImageBitmap' in window)) return false
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch { return false }
}

/** The fixed picture behind the page. It reads [data-view] sections and moves the camera to match the scroll position. */
export default function Stage({ onScreen, onStop }: { onScreen: (slug: string) => void; onStop: (stop: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null)

  useEffect(() => {
    const root = document.documentElement, cv = canvas.current!, content = document.getElementById('smooth-content')!, solid = content.querySelector<HTMLElement>('.solid')!
    let scene: Counter | null = null, gone = false, marks: { from: number; to: number; v: number; end: boolean }[] = [], view = 0, stop = -1

    const measure = () => {
      const vh = innerHeight
      marks = [...content.querySelectorAll<HTMLElement>('[data-view]')].map(el => {
        const r = el.getBoundingClientRect(), top = r.top + scrollPos(), v = Number(el.dataset.view), end = el.hasAttribute('data-closing')
        if (end) return { from: top + 1, to: Infinity, v, end }
        if (v === 0) return { from: -Infinity, to: vh * 0.52, v, end }
        if (v === 9) return { from: top + vh * 0.5, to: top + r.height, v, end }
        return { from: top + r.height * 0.36, to: top + r.height * 0.64, v, end }
      })
    }
    const sync = (jump = false) => {
      const y = scrollPos() + innerHeight / 2, i = marks.findIndex(m => y < m.to), m = marks[i < 0 ? marks.length - 1 : i]
      if (!m) return
      let v = m.v, cut = jump
      const p = marks[i - 1]
      if (y < m.from && p) { const f = (y - p.to) / (m.from - p.to); if (Math.abs(m.v - p.v) === 1) v = p.v + f * (m.v - p.v); else { v = f < 0.5 ? p.v : m.v; cut = true } }
      const s = solid.getBoundingClientRect(), covered = s.top <= 0 && s.bottom >= innerHeight, closing = m.end && s.bottom < innerHeight * 1.2
      const at = covered ? 'solid' : closing ? 'closing' : v < 0.5 ? 'hero' : v < 8.5 ? 'stop' : 'city'
      if (root.dataset.at !== at) root.dataset.at = at
      root.toggleAttribute('data-solid-top', s.top <= 64 && s.bottom > 64)
      const n = at === 'stop' ? Math.max(1, Math.round(v)) : 0
      if (n !== stop) { stop = n; onStop(n) }
      if (closing) scene?.setClosing((innerHeight - s.bottom) / innerHeight)
      else scene?.setClosing(0)
      if (cut && Math.abs(v - view) < 0.001) cut = jump
      scene?.setView(v, cut); view = v
      scene?.setAwake(!covered)
      setTip(null)
    }
    const refresh = () => { measure(); scene?.resize(); sync() }

    measure(); sync(true)
    // Scrolling before the scene is ready brings in the stills.
    const off = onScroll(() => { root.classList.remove('scene-soon'); sync() }), grow = new ResizeObserver(() => { measure(); sync() })
    grow.observe(content); window.addEventListener('resize', refresh)
    // A fresh visit to #library should rest on that stop. Reload and Back keep the position the browser restored.
    const id = location.hash.slice(1), visit = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (id && visit?.type === 'navigate') requestAnimationFrame(() => scrollToId(id))
    startSmoothScroll().then(() => { if (!gone) { measure(); sync(true) } })

    const fall = () => { scene?.dispose(); scene = null; root.classList.remove('scene-on'); root.classList.add('no-scene') }
    const theme = new MutationObserver(() => scene?.setTheme(root.classList.contains('light') ? 'day' : 'night'))
    theme.observe(root, { attributes: true, attributeFilter: ['class'] })

    const start = async () => {
      const { createCounter } = await import('../scene/counter'); if (gone) return
      const month = Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila', month: 'numeric' }))
      try {
        scene = createCounter(cv, { days: history, theme: root.classList.contains('light') ? 'day' : 'night', seasonal: (month >= 9 || month === 1) && !location.search.includes('shoot'), onLost: fall, onReady: () => root.classList.add('scene-on') })
      } catch { return fall() }
      sync(true)
      if (import.meta.env.DEV || location.search.includes('shoot')) Object.assign(window, { scene })
    }
    let idle = 0
    const go = () => { idle = window.setTimeout(() => { void start() }, 120) }
    if (!reducedMotion() && capable()) { if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true }) }
    else root.classList.add('no-scene')

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') scene?.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1)
      if (e.target !== cv) return setTip(null)
      const hit = scene?.pick(e.clientX, e.clientY)
      cv.style.cursor = hit?.kind === 'screen' ? 'zoom-in' : ''
      setTip(hit?.kind === 'day' ? { x: hit.x, y: hit.y, text: `${hit.day.count || 'No'} contribution${hit.day.count === 1 ? '' : 's'}, ${longDate(hit.day.date)}` } : null)
    }
    const click = (e: MouseEvent) => { const hit = scene?.pick(e.clientX, e.clientY); if (hit?.kind === 'screen') onScreen(projects[hit.stop - 1].slug) }
    window.addEventListener('pointermove', move, { passive: true }); cv.addEventListener('click', click)
    return () => { gone = true; clearTimeout(idle); off(); grow.disconnect(); theme.disconnect(); window.removeEventListener('resize', refresh); window.removeEventListener('load', go); window.removeEventListener('pointermove', move); cv.removeEventListener('click', click); scene?.dispose(); root.classList.remove('scene-on') }
  }, [])

  return (
    <>
      <div className="stage" aria-hidden="true">
        <canvas ref={canvas} />
        <div className="shade shade-hero" /><div className="shade shade-stop" /><div className="shade shade-city" />
      </div>
      {tip && <div role="presentation" className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-[calc(100%+10px)] whitespace-nowrap rounded bg-ink px-3 pb-1 pt-1.5 text-[0.95rem] font-semibold text-paper" style={{ left: tip.x, top: tip.y }}>{tip.text}</div>}
    </>
  )
}
