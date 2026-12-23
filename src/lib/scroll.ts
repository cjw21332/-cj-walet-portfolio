import type { ScrollSmoother as Smoother } from 'gsap/ScrollSmoother'

export const reducedMotion = () => document.documentElement.classList.contains('reduce-motion')

let smoother: Smoother | null = null, landing = false
let go: ((top: number) => void) | null = null
const listeners = new Set<() => void>()
const tell = () => listeners.forEach(f => f())

/** Calls back on every scroll step, native or smoothed. */
export function onScroll(f: () => void) {
  if (!listeners.size) window.addEventListener('scroll', tell, { passive: true })
  listeners.add(f)
  return () => { listeners.delete(f); if (!listeners.size) window.removeEventListener('scroll', tell) }
}
export const scrollPos = () => (smoother ? smoother.scrollTop() : window.scrollY)

/** Inertial scrolling for mouse and trackpad. Touch keeps the phone's own scrolling, which is already smooth. */
export async function startSmoothScroll() {
  if (smoother || reducedMotion() || !matchMedia('(pointer: fine)').matches) return
  const [{ gsap }, { ScrollTrigger }, { ScrollSmoother }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('gsap/ScrollSmoother')])
  gsap.registerPlugin(ScrollTrigger, ScrollSmoother)
  smoother = ScrollSmoother.create({ wrapper: '#smooth-wrapper', content: '#smooth-content', smooth: 0.9, onUpdate: tell, onFocusIn: () => !landing }) // it would re-centre whatever scrollToId focuses
  let glide: gsap.core.Tween | null = null
  go = top => { glide?.kill(); glide = gsap.to(smoother, { scrollTop: top, duration: 0.8, ease: 'power2.inOut', onComplete: () => { glide = null } }) }
  // The visitor always wins over a glide.
  for (const type of ['wheel', 'pointerdown', 'keydown'] as const) window.addEventListener(type, () => { glide?.kill(); glide = null }, { passive: true })
  // Coming to rest between two stops cuts both off, so the page settles on the next one in the direction of travel.
  const stops = [...document.querySelectorAll<HTMLElement>('#work [data-view]')]
  let from = window.scrollY // where the page is heading; scrollPos() is where the glide has got to
  if (stops.length) ScrollTrigger.addEventListener('scrollEnd', () => {
    const y = window.scrollY, to = restingPlace(y, stops.map(restOf), y >= from, innerHeight)
    from = y
    if (!glide && !smoother?.paused() && Math.abs(to - y) > 2) go?.(to)
  })
  tell()
}

/** Distance from the top of the page. Measured against the content, so it is right even while the page is still gliding. */
const topOf = (el: HTMLElement) => el.getBoundingClientRect().top - document.getElementById('smooth-content')!.getBoundingClientRect().top
/** Stops are taller than the screen: they rest on their middle, where the camera stands. */
const restOf = (el: HTMLElement) => topOf(el) + (el.offsetHeight - innerHeight) / 2

/** Where a scroll that ends at y should settle. Before the first stop and after the last one the page is left alone. */
export function restingPlace(y: number, rests: number[], down: boolean, screen: number) {
  const slack = screen * 0.06, first = rests[0], last = rests[rests.length - 1]
  if (y < first - screen * 0.6 || y > last + slack || (!down && y < first - slack)) return y
  const near = rests.find(r => Math.abs(r - y) <= slack)
  return near ?? (down ? rests.find(r => r > y) : [...rests].reverse().find(r => r < y)) ?? y
}

export function scrollToId(id: string) {
  const el = document.getElementById(id); if (!el) return
  // Other sections land with their title just under the header, so as much as possible of what follows is on screen.
  const stop = el.dataset.view && id !== 'top' && id !== 'github', top = id === 'top' ? 0 : stop ? restOf(el) : topOf(el) + (id === 'github' ? 0 : Math.max(0, parseFloat(getComputedStyle(el).paddingTop) - 6.2 * parseFloat(getComputedStyle(document.documentElement).fontSize)))
  if (go) go(Math.max(0, top))
  else window.scrollTo({ top, behavior: reducedMotion() ? 'auto' : 'smooth' })
  // Keyboard and screen reader users continue from where they landed.
  el.tabIndex = -1; landing = true; el.focus({ preventScroll: true }); landing = false
}

/** Holds the page still while a dialog is open. */
export function lockScroll(on: boolean) { smoother?.paused(on); document.documentElement.style.overflow = on && !smoother ? 'hidden' : '' }
