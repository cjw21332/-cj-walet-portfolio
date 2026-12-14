import { useLayoutEffect, useRef } from 'react'
import { projects } from '../data/content'
import walkthroughs from '../data/walkthroughs.json'
import { gsap, reducedMotion, scrollToId } from '../lib/motion'

type Step = { file: string; w: number; h: number }
const shots = walkthroughs as Record<string, Step[]>
const year = (ym: string) => ym.slice(0, 4)

/**
 * Pinned index of all eight projects: on wide screens the page holds still while the covers travel sideways,
 * so the whole body of work is seen before diving into each one. Narrow screens and reduced motion get a plain scroll row.
 */
export default function ProjectStrip() {
  const pin = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLOListElement>(null)

  useLayoutEffect(() => {
    if (reducedMotion() || !pin.current || !track.current) return
    const mm = gsap.matchMedia()
    mm.add('(min-width: 1024px)', () => {
      const distance = () => track.current!.scrollWidth - pin.current!.clientWidth
      gsap.to(track.current, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: { trigger: pin.current, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true },
      })
    })
    return () => mm.revert()
  }, [])

  return (
    <div ref={pin} className="relative overflow-hidden lg:flex lg:h-[100svh] lg:items-center">
      <ol ref={track} className="flex gap-5 overflow-x-auto px-5 pb-4 sm:px-8 lg:overflow-visible lg:px-12 lg:pb-0 [scrollbar-width:thin]" aria-label="All projects">
        {projects.map((p, i) => {
          const first = shots[p.shots]?.[0]
          const phone = first && first.h > first.w
          return (
            <li key={p.repo} className="shrink-0">
              <a href={`#p-${p.repo}`} onClick={e => { e.preventDefault(); scrollToId(`p-${p.repo}`) }}
                className="group block w-[78vw] max-w-[26rem] sm:w-[22rem] lg:w-[30rem]">
                <div className={`relative overflow-hidden rounded-2xl border border-rule bg-raised ${phone ? 'aspect-[16/11] flex items-end justify-center' : 'aspect-[16/11]'}`}>
                  {first && (
                    <img src={`/shots/${p.shots}/${first.file}`} alt="" loading="lazy" width={first.w} height={first.h}
                      className={`transition-transform duration-700 ease-out group-hover:scale-[1.04] ${phone ? 'h-[92%] w-auto rounded-t-xl object-cover object-top' : 'h-full w-full object-cover object-top'}`} />
                  )}
                  <span className="absolute left-4 top-4 rounded-full bg-paper/80 px-3 py-1 font-mono text-[0.72rem] text-sky backdrop-blur">
                    {String(i + 1).padStart(2, '0')} · {year(p.started)}
                  </span>
                </div>
                <p className="mt-4 flex items-baseline justify-between gap-4">
                  <span className="font-display text-xl font-extrabold tracking-tight transition-colors group-hover:text-sky">{p.name}</span>
                  <span aria-hidden="true" className="font-mono text-sm text-muted transition-transform group-hover:translate-x-1 group-hover:text-sky">→</span>
                </p>
                <p className="meta mt-1">{p.platform}</p>
              </a>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
