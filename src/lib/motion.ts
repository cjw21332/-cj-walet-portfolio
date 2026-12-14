import { createElement, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollSmoother } from 'gsap/ScrollSmoother'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText)
// Dev only: lets the timelines be inspected from the console.
if (import.meta.env.DEV) Object.assign(window, { gsap, ScrollTrigger })

// Motion is on for everyone by default. Visitors can switch it off with the nav's Motion toggle (remembered),
// or with ?motion=off. The class is set before first paint in index.html.
export const reducedMotion = () => document.documentElement.classList.contains('reduce-motion')
export function setMotion(on: boolean) {
  try { localStorage.setItem('motion', on ? 'on' : 'off') } catch { /* private mode: still reload with the new choice for this visit */ }
  const url = new URL(location.href)
  url.searchParams.delete('motion')
  if (!on) url.searchParams.set('motion', 'off')
  location.replace(url)
}
export const EASE = 'expo.out'

let smoother: ScrollSmoother | null = null

/**
 * GSAP ScrollSmoother around the page: inertial scroll plus data-speed / data-lag parallax.
 * Children mount only after the smoother exists, so every ScrollTrigger is created against it.
 * Reduced motion: native scrolling, no smoother.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const wrapper = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  useLayoutEffect(() => {
    if (!reducedMotion()) {
      smoother = ScrollSmoother.create({ wrapper: wrapper.current!, content: content.current!, smooth: 1, effects: true, smoothTouch: 0.1 })
    }
    setReady(true)
    return () => { smoother?.kill(); smoother = null }
  }, [])
  useLayoutEffect(() => {
    if (!ready) return
    ScrollTrigger.refresh()
    // Content mounts after the browser's own hash jump, so honour deep links (#work) here.
    const id = location.hash.slice(1)
    if (id) requestAnimationFrame(() => scrollToId(id))
  }, [ready])
  return createElement('div', { id: 'smooth-wrapper', ref: wrapper },
    createElement('div', { id: 'smooth-content', ref: content }, ready ? children : null))
}

export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  if (smoother) smoother.scrollTo(el, true, 'top 72px')
  else el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' })
}

/** Lines rise out of a mask when the element enters the viewport. Text stays readable if JS or GSAP fails. */
export function useSplitReveal(ref: RefObject<HTMLElement>, opts: { type?: 'lines' | 'chars' | 'words'; delay?: number; onLoad?: boolean } = {}) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || reducedMotion()) return
    const type = opts.type ?? 'lines'
    const ctx = gsap.context(() => {
      const split = SplitText.create(el, { type: type === 'lines' ? 'lines' : type === 'chars' ? 'lines,words,chars' : 'lines,words', mask: 'lines', linesClass: 'split-line' })
      const targets = type === 'lines' ? split.lines : type === 'chars' ? split.chars : split.words
      gsap.from(targets, {
        yPercent: 110,
        opacity: 0,
        duration: type === 'chars' ? 1.1 : 1,
        ease: EASE,
        stagger: type === 'chars' ? 0.025 : 0.08,
        delay: opts.delay ?? 0,
        scrollTrigger: opts.onLoad ? undefined : { trigger: el, start: 'top 85%', once: true },
      })
    }, el)
    return () => ctx.revert()
  }, [])
}

/** Words brighten one by one as the paragraph scrolls through the viewport (scrubbed, so it follows the reader). */
export function useScrubWords(ref: RefObject<HTMLElement>) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || reducedMotion()) return
    const ctx = gsap.context(() => {
      const split = SplitText.create(el, { type: 'words' })
      gsap.fromTo(split.words, { opacity: 0.16 }, {
        opacity: 1,
        stagger: 0.08,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true },
      })
    }, el)
    return () => ctx.revert()
  }, [])
}

export { gsap, ScrollTrigger, SplitText }
