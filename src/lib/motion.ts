import { useEffect, useLayoutEffect, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger, SplitText)

// ?motion=on forces full motion (for reviewing animations on machines that report reduced motion).
export const reducedMotion = () => !location.search.includes('motion=on') && matchMedia('(prefers-reduced-motion: reduce)').matches
export const EASE = 'expo.out'

let lenis: Lenis | null = null
export const getLenis = () => lenis

/** Inertial scrolling driven by GSAP's ticker so ScrollTrigger and Lenis share one clock. Off for reduced motion. */
export function useSmoothScroll() {
  useEffect(() => {
    if (reducedMotion()) return
    lenis = new Lenis({ duration: 1.15, anchors: { offset: -72 }, smoothWheel: true })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (t: number) => lenis?.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      lenis?.destroy()
      lenis = null
    }
  }, [])
}

export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) lenis.scrollTo(el, { offset: -72 })
  else el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' })
}

/** Lines rise out of a mask when the element enters the viewport. Text stays readable if JS or GSAP fails. */
export function useSplitReveal(ref: RefObject<HTMLElement>, opts: { type?: 'lines' | 'chars' | 'words'; delay?: number; onLoad?: boolean } = {}) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || reducedMotion()) return
    const type = opts.type ?? 'lines'
    const ctx = gsap.context(() => {
      const split = SplitText.create(el, { type: type === 'lines' ? 'lines' : `lines,${type}`, mask: 'lines', linesClass: 'split-line' })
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

export { gsap, ScrollTrigger }
