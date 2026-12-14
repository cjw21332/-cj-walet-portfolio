import { useLayoutEffect, useRef } from 'react'
import { CV, EMAIL, GITHUB } from '../data/content'
import { gsap, reducedMotion, SplitText } from '../lib/motion'
import { CardFaces } from './About'

/**
 * Hero: a timed intro (name rises letter by letter, then the role, the card and the "since" line),
 * then a scroll-scrubbed exit where the 3D floor tilts back and the cobalt lights swell and turn.
 */
export default function Hero() {
  const root = useRef<HTMLElement>(null)
  const name = useRef<HTMLHeadingElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const mobileCard = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (reducedMotion() || !root.current) return
    const ctx = gsap.context(() => {
      const split = SplitText.create(name.current!, { type: 'lines,words,chars', mask: 'lines', linesClass: 'split-line' })
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
      tl.from(split.chars, { yPercent: 115, duration: 1.4, stagger: 0.022 }, 0.15)
        .from('[data-hero-in]', { opacity: 0, y: 16, duration: 1.6, stagger: 0.12 }, 0.6)
        .from('[data-since]', { opacity: 0, x: 24, duration: 1.6 }, 1.4)
      if (mobileCard.current && innerWidth < 640) {
        tl.from(mobileCard.current, { autoAlpha: 0, duration: 1.4 }, 0.6)
          .to(mobileCard.current, { rotateY: 180, duration: 1.1, ease: 'power2.inOut' }, 2.6)
      }

      const scrub = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 2 }
      gsap.utils.toArray<HTMLElement>('.orb', scene.current).forEach((orb, i) => {
        gsap.to(orb, { scale: 1.8 + 0.4 * i, opacity: i === 0 ? 0.5 : 0.3, rotation: i % 2 ? -45 : 45, ease: 'none', scrollTrigger: scrub })
      })
      gsap.to('.floor', { rotateX: 78, yPercent: -12, ease: 'none', scrollTrigger: scrub })
      gsap.to(name.current, { yPercent: -30, opacity: 0.15, ease: 'none', scrollTrigger: { ...scrub, scrub: 1 } })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <header id="top" ref={root} className="relative flex min-h-[100svh] items-center justify-center overflow-hidden">
      {/* Scene: cobalt lights over a 3D grid floor. Decorative. */}
      <div ref={scene} aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="orb absolute left-[12%] top-[18%] h-[38vmax] w-[38vmax] rounded-[42%] bg-accent/25 blur-[90px]" />
        <div className="orb absolute right-[8%] top-[34%] h-[30vmax] w-[30vmax] rounded-[38%] bg-sky/15 blur-[100px]" />
        <div className="orb absolute bottom-[-10%] left-[40%] h-[26vmax] w-[26vmax] rounded-[45%] bg-accent/20 blur-[110px]" />
        <div className="absolute inset-x-0 bottom-0 h-[62%]" style={{ perspective: '900px', perspectiveOrigin: '50% 0%' }}>
          <div className="floor absolute inset-x-[-50%] top-0 h-[160%] origin-top"
            style={{
              transform: 'rotateX(64deg)',
              backgroundImage: 'linear-gradient(rgb(var(--sky) / 0.16) 1px, transparent 1px), linear-gradient(90deg, rgb(var(--sky) / 0.16) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
              maskImage: 'linear-gradient(to bottom, black 10%, transparent 75%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 10%, transparent 75%)',
            }} />
        </div>
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-paper to-transparent" />
      </div>

      <div className="page relative z-10 pb-24 pt-32 text-center">
        <p data-hero-in data-speed="1.05" className="meta uppercase tracking-[0.18em] text-sky">Web &amp; mobile developer · Quezon City</p>
        <h1 ref={name} data-speed="0.95" aria-label="Charles James “CJ” Walet"
          className="mx-auto mt-6 font-display font-extrabold uppercase leading-[0.9] tracking-[-0.035em] text-[clamp(2.05rem,6.2vw,6.6rem)]">
          <span aria-hidden="true" className="block">Charles James</span>
          <span aria-hidden="true" className="block"><span className="text-accent">“CJ”</span> Walet</span>
        </h1>

        {/* Phone: the card lives in the hero and flips here. Wider screens: it flies down into About (see About.tsx). */}
        <div ref={mobileCard} className="relative mx-auto mt-8 h-[190px] w-[150px] sm:hidden" style={{ transformStyle: 'preserve-3d' }}>
          <CardFaces />
        </div>
        <div aria-hidden="true" className="hidden h-[230px] sm:block" />

        <p data-since className="meta mx-auto mt-2 max-w-max uppercase tracking-[0.2em] text-muted sm:absolute sm:right-[12%] sm:top-[58%] sm:mt-0">
          Building since 2024
        </p>

        <div data-hero-in className="mt-10 flex flex-wrap justify-center gap-3">
          <a className="btn-primary" href={CV} download="Walet_Charles_James_CV.pdf">Download CV</a>
          <a className="btn-quiet" href={`mailto:${EMAIL}`}>Email me</a>
          <a className="btn-quiet" href={`https://github.com/${GITHUB}`} target="_blank" rel="noreferrer">GitHub</a>
        </div>
      </div>

      <p data-hero-in aria-hidden="true" className="meta absolute bottom-8 left-1/2 -translate-x-1/2 uppercase tracking-[0.2em]">Scroll</p>
    </header>
  )
}
