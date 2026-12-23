import { useSyncExternalStore } from 'react'

const watch = (f: () => void) => { const o = new MutationObserver(f); o.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); return () => o.disconnect() }
const useClass = (name: string) => useSyncExternalStore(watch, () => document.documentElement.classList.contains(name), () => false)

export const useLight = () => useClass('light')
export const useMotionOff = () => useClass('reduce-motion')

export function toggleLight() {
  const light = document.documentElement.classList.toggle('light')
  try { localStorage.setItem('theme', light ? 'light' : 'dark') } catch { /* private mode: applies to this page only */ }
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = light ? '#eef3fc' : '#050f30'
}

/** Smooth scrolling and the 3D scene are set up once per page, so changing this reloads. */
export function setMotion(on: boolean) {
  try { localStorage.setItem('motion', on ? 'on' : 'off') } catch { /* private mode: carried in the address instead */ }
  const url = new URL(location.href); url.searchParams.delete('motion'); if (!on) url.searchParams.set('motion', 'off')
  history.replaceState(null, '', url); location.reload() // replace() alone would only scroll when the address has a #
}
