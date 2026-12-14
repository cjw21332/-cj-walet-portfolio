import { useLayoutEffect, useRef } from 'react'
import { gsap, reducedMotion, useSplitReveal } from '../lib/motion'

/** Two faces of one card: a cobalt "CJ" front, and the portrait on the back (rotated 180deg). */
export function CardFaces() {
  const face = 'absolute inset-0 overflow-hidden rounded-[1.4rem] border border-rule shadow-[0_40px_90px_-30px_rgb(var(--accent)/0.65)] [backface-visibility:hidden] [-webkit-backface-visibility:hidden]'
  return (
    <>
      <div className={`${face} flex flex-col justify-between bg-accent p-4 text-left text-white`}
        style={{ backgroundImage: 'linear-gradient(rgb(255 255 255 / 0.09) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.09) 1px, transparent 1px)', backgroundSize: '18px 18px' }}>
        <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] opacity-80">Est. 2024</span>
        <span className="font-display text-[3.2rem] font-extrabold leading-none tracking-tight">CJ</span>
        <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] opacity-80">Web · Mobile</span>
      </div>
      <div className={`${face} [transform:rotateY(180deg)]`}>
        <img src="/img/portrait-720.jpg" alt="Portrait of Charles James Walet" width={720} height={720} className="h-full w-full object-cover" />
      </div>
    </>
  )
}

/**
 * On wider screens the card starts small under the hero name and, as About scrolls into place,
 * travels down, grows to fill its slot and turns over to show the portrait (scrubbed to scroll).
 */
export default function About() {
  const card = useRef<HTMLDivElement>(null)
  const h = useRef<HTMLHeadingElement>(null)
  useSplitReveal(h, { type: 'chars' })

  useLayoutEffect(() => {
    const el = card.current
    if (!el || reducedMotion() || innerWidth < 640) return
    let ctx: gsap.Context | undefined
    const frame = requestAnimationFrame(() => {
      const name = document.querySelector('#top h1')
      if (!name) return
      ctx = gsap.context(() => {
        const n = name.getBoundingClientRect()
        const end = el.getBoundingClientRect()
        const w = 150, hgt = 190
        gsap.set(el, { width: w, height: hgt })
        const start = el.getBoundingClientRect()
        gsap.set(el, { x: innerWidth / 2 - w / 2 - start.left, y: n.bottom + 28 - start.top, rotateY: 0, autoAlpha: 0 })
        gsap.to(el, { autoAlpha: 1, duration: 1.6, delay: 1.1, ease: 'power2.out' })
        gsap.to(el, {
          x: 0, y: 0, width: end.width, height: end.height, rotateY: 180, ease: 'none',
          scrollTrigger: { trigger: '#about', start: 'top bottom', end: 'top 15%', scrub: 1.5 },
        })
      })
    })
    return () => { cancelAnimationFrame(frame); ctx?.revert() }
  }, [])

  return (
    <section id="about" aria-labelledby="about-title" className="relative z-20 py-24 sm:flex sm:min-h-[100svh] sm:items-center lg:py-32">
      <div className="page grid gap-12 sm:grid-cols-3 sm:items-end sm:gap-10 lg:gap-14">
        <div data-speed="1.06">
          <h2 id="about-title" ref={h} className="font-display text-[clamp(2.2rem,4.4vw,4rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.025em]">Hi, I’m CJ</h2>
          <p className="mt-6 text-[1.2rem] font-semibold leading-relaxed text-ink/80">
            A 4th-year BSIT student at Quezon City University who builds full-stack systems for the web and for phones.
          </p>
        </div>

        <div className="mx-auto w-full max-w-[19rem]">
          <div ref={card} className="relative aspect-[4/5] w-full" style={{ transformStyle: 'preserve-3d' }}>
            <div className="hidden h-full w-full sm:block" style={{ transformStyle: 'preserve-3d' }}><CardFaces /></div>
            <img src="/img/portrait-720.jpg" alt="Portrait of Charles James Walet" width={720} height={720}
              className="h-full w-full rounded-[1.4rem] border border-rule object-cover sm:hidden" />
          </div>
        </div>

        <div data-speed="0.94" className="space-y-5 text-[1.02rem] leading-relaxed text-ink/80">
          <p>
            I like the part of software where it meets a real place: the cashier who needs change shown before the customer asks, the site office
            tracking materials and payroll, the parish staff exporting every registration to Excel in one click.
          </p>
          <p>
            React and TypeScript on the front; Flask, NestJS, Express or PHP behind it; MySQL or MongoDB underneath. Seven weeks as an IT technician
            intern at Concentrix taught me what keeping systems running for other people actually takes.
          </p>
          <dl className="grid grid-cols-3 gap-4 border-t border-rule pt-5">
            <div><dt className="meta">Systems</dt><dd className="mt-1 font-display text-2xl font-extrabold">8</dd></div>
            <div><dt className="meta">Certificates</dt><dd className="mt-1 font-display text-2xl font-extrabold">9</dd></div>
            <div><dt className="meta">Graduating</dt><dd className="mt-1 font-display text-2xl font-extrabold">2027</dd></div>
          </dl>
        </div>
      </div>
    </section>
  )
}
