import { useRef, type PointerEvent } from 'react'
import { gsap, reducedMotion, useSplitReveal } from '../lib/motion'

/** Portrait card that leans toward the pointer in 3D, with a light sheen that follows it. */
function TiltCard() {
  const card = useRef<HTMLDivElement>(null)
  const sheen = useRef<HTMLDivElement>(null)
  const still = reducedMotion()

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (still || e.pointerType !== 'mouse' || !card.current) return
    const r = card.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    gsap.to(card.current, { rotateY: x * 16, rotateX: -y * 16, duration: 0.6, ease: 'power3.out' })
    gsap.to(sheen.current, { opacity: 1, background: `radial-gradient(circle at ${(x + 0.5) * 100}% ${(y + 0.5) * 100}%, rgb(var(--sky) / 0.28), transparent 55%)`, duration: 0.4 })
  }
  const leave = () => {
    if (!card.current) return
    gsap.to(card.current, { rotateX: 0, rotateY: 0, duration: 0.9, ease: 'elastic.out(1, 0.6)' })
    gsap.to(sheen.current, { opacity: 0, duration: 0.4 })
  }

  return (
    <div className="mx-auto w-full max-w-[22rem]" style={{ perspective: '1000px' }} onPointerMove={move} onPointerLeave={leave}>
      <div ref={card} className="relative overflow-hidden rounded-[1.75rem] border border-rule bg-raised shadow-[0_40px_90px_-40px_rgb(var(--accent)/0.6)]" style={{ transformStyle: 'preserve-3d' }}>
        <img src="/img/portrait-720.jpg" alt="Charles James Walet" width={720} height={720} loading="lazy" className="aspect-[4/5] w-full object-cover" />
        <div ref={sheen} aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-paper/95 via-paper/60 to-transparent p-5 pt-16">
          <p className="font-display text-xl font-extrabold uppercase tracking-tight">CJ Walet</p>
          <p className="meta mt-1">Quezon City, Philippines</p>
        </div>
      </div>
    </div>
  )
}

export default function About() {
  const h = useRef<HTMLHeadingElement>(null)
  useSplitReveal(h, { type: 'chars' })
  return (
    <section id="about" aria-labelledby="about-title" className="section">
      <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5"><TiltCard /></div>
        <div className="lg:col-span-7">
          <h2 id="about-title" ref={h} className="chapter-title">Hi, I’m CJ</h2>
          <div className="mt-8 max-w-[38rem] space-y-5 text-[1.075rem] leading-relaxed text-ink/85">
            <p>
              I’m a 4th-year BSIT student at Quezon City University. I like the part of software where it meets a real place: the cashier who needs
              change shown before the customer asks, the site office tracking materials and payroll, the parish staff exporting every registration to Excel in one click.
            </p>
            <p>
              Most of what I build is full stack. React and TypeScript on the front, Flask, NestJS, Express or plain PHP behind it, and MySQL or MongoDB
              underneath. I spent seven weeks as an IT technician intern at Concentrix, keeping workstations running for the people who depend on them.
            </p>
          </div>
          <dl className="mt-10 grid max-w-[38rem] grid-cols-3 gap-6 border-t border-rule pt-6">
            <div><dt className="meta">Systems built</dt><dd className="mt-1 font-display text-3xl font-extrabold">8</dd></div>
            <div><dt className="meta">Certifications</dt><dd className="mt-1 font-display text-3xl font-extrabold">9</dd></div>
            <div><dt className="meta">Graduating</dt><dd className="mt-1 font-display text-3xl font-extrabold">2027</dd></div>
          </dl>
        </div>
      </div>
    </section>
  )
}
