import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { certs, education, experience, GITHUB, projects, skills, type Cert, type Project } from '../data/content'
import walkthroughs from '../data/walkthroughs.json'
import languages from '../data/languages.json'
import { gsap, reducedMotion, SplitText, useSplitReveal } from '../lib/motion'
import Activity from './Activity'
import Walkthrough from './Walkthrough'
import SkylinePanel from './SkylinePanel'

const month = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
const shots = walkthroughs as Record<string, { file: string; title: string; w: number; h: number }[]>

function Section({ id, title, note, children }: { id: string; title: string; note?: ReactNode; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useSplitReveal(heading, { type: 'chars' })
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="section">
      <div className="mb-14 flex flex-col gap-5 lg:mb-20 lg:flex-row lg:items-end lg:justify-between">
        <h2 id={`${id}-title`} ref={heading} className="chapter-title">{title}</h2>
        {note && <p className="max-w-[26rem] text-[0.95rem] leading-relaxed text-muted lg:pb-3 lg:text-right">{note}</p>}
      </div>
      {children}
    </section>
  )
}

/** Letters roll up to a sky copy on hover/focus/active: the reference's stagger-hover, done in CSS. */
export function Roll({ text }: { text: string }) {
  return (
    <span className="roll" aria-label={text}>
      {[...text].map((c, i) => (
        <span key={i} aria-hidden="true" className="roll-char">
          <span className="roll-inner" style={{ transitionDelay: `${i * 18}ms` }}>
            <span>{c === ' ' ? ' ' : c}</span>
            <span className="text-sky">{c === ' ' ? ' ' : c}</span>
          </span>
        </span>
      ))}
    </span>
  )
}

/** Pinned statement: the screen holds while the words fill in one by one (200vh of scroll for one paragraph). */
export function Statement() {
  const outer = useRef<HTMLElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const p = useRef<HTMLParagraphElement>(null)
  const still = useMemo(reducedMotion, [])
  useLayoutEffect(() => {
    if (still) return
    const ctx = gsap.context(() => {
      const split = SplitText.create(p.current!, { type: 'words' })
      gsap.set(split.words, { opacity: 0.14 })
      gsap.to(split.words, {
        opacity: 1, stagger: 0.18, ease: 'none',
        scrollTrigger: { trigger: outer.current, start: 'top top', end: 'bottom bottom', pin: inner.current, pinSpacing: false, anticipatePin: 1, scrub: 0.6 },
      })
    }, outer)
    return () => ctx.revert()
  }, [])
  return (
    <section ref={outer} aria-label="What I do" className={still ? 'py-28' : 'relative h-[200vh]'}>
      <div ref={inner} className={still ? '' : 'flex h-[100svh] items-center'}>
        <div className="page">
          <p ref={p} className="max-w-[62rem] font-display text-[clamp(1.75rem,4.2vw,3.6rem)] font-bold leading-[1.1] tracking-[-0.015em]">
            <span className="text-sky">Building</span> for the counter, the site office, the library desk and the parish registry. Software people
            run their day on, built for the web and for phones, from the database to the last button.
          </p>
        </div>
      </div>
    </section>
  )
}

const norm = (s: string) => s.toLowerCase().replace(/ (8|atlas)$/, '').replace('html & css', 'css').replace('git & github', 'git')
const usedIn = (skill: string) => projects.filter(p => p.stack.some(s => norm(s) === norm(skill))).map(p => p.name)

export function Skills() {
  const [active, setActive] = useState(0)
  const group = skills[active]
  return (
    <Section id="skills" title="Skills" note="Pick a discipline to see the technologies and which of my projects use them.">
      <div className="grid items-start gap-10 md:min-h-[28rem] md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <ul role="tablist" aria-label="Skill disciplines" className="space-y-1">
          {skills.map((s, i) => (
            <li key={s.group} role="presentation">
              <button type="button" role="tab" aria-selected={i === active} aria-controls="skill-panel" data-active={i === active}
                onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}
                className={`block py-1 font-display text-[clamp(2.2rem,4.6vw,3.8rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.04em] transition-colors ${i === active ? 'text-ink' : 'text-muted/50 hover:text-ink'}`}>
                <Roll text={s.group} />
              </button>
            </li>
          ))}
        </ul>
        <div id="skill-panel" role="tabpanel" aria-label={group.group} className="relative border-l border-rule pl-6 sm:pl-10">
          <div key={group.group} className="wt-fade">
            <p className="meta uppercase">{group.items.length} technologies</p>
            <ul className="mt-6 divide-y divide-rule">
              {group.items.map(item => {
                const used = usedIn(item)
                return (
                  <li key={item} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3.5">
                    <span className="text-[1.15rem] font-semibold">{item}</span>
                    <span className="meta text-right">{used.length ? `${used.length} project${used.length > 1 ? 's' : ''} · ${used.slice(0, 3).join(', ')}${used.length > 3 ? ' …' : ''}` : 'Coursework & tooling'}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </Section>
  )
}

const TONES = [
  { bg: '#12204A', fg: '#E6EEFF' }, { bg: '#3A63FF', fg: '#FFFFFF' }, { bg: '#0F1834', fg: '#E6EEFF' }, { bg: '#1D3B8F', fg: '#FFFFFF' },
  { bg: '#8DB6FF', fg: '#0A1124' }, { bg: '#16285C', fg: '#E6EEFF' }, { bg: '#2B4FD1', fg: '#FFFFFF' }, { bg: '#0C1530', fg: '#E6EEFF' },
]

function Panel({ p, i, active, onActivate, onOpen }: { p: Project; i: number; active: boolean; onActivate: () => void; onOpen: () => void }) {
  const cover = shots[p.shots]?.[0]
  const phone = cover && cover.h > cover.w
  const tone = TONES[i % TONES.length]
  return (
    <motion.li layout animate={{ flexGrow: active ? 8 : 1 }} transition={{ type: 'spring', stiffness: 90, damping: 26 }}
      onMouseEnter={onActivate} onFocus={onActivate} onClick={onActivate}
      className="relative min-w-0 cursor-pointer overflow-hidden rounded-[1.4rem] border border-white/10 lg:h-full lg:basis-0"
      style={{ background: tone.bg, color: tone.fg }}>
      <div className={`flex h-full flex-col p-5 lg:p-7 ${active ? '' : 'lg:items-center lg:justify-between'}`}>
        <div className={`flex items-center justify-between gap-4 font-mono text-[0.72rem] uppercase tracking-[0.14em] opacity-80 ${active ? '' : 'lg:flex-col'}`}>
          <span>{String(i + 1).padStart(2, '0')}</span>
          <span>{p.started.slice(0, 4)}</span>
        </div>
        {!active && (
          <h3 className="mt-3 font-display text-xl font-extrabold tracking-tight lg:mt-0 lg:rotate-180 lg:text-[1.35rem] lg:[writing-mode:vertical-rl]">
            <button type="button" aria-expanded={false} onFocus={onActivate} className="text-left">{p.name}</button>
          </h3>
        )}
        {active && (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="mt-5 flex min-h-0 flex-1 flex-col gap-6 lg:flex-row">
            <div className="flex min-w-0 flex-col lg:w-[52%] lg:shrink-0">
              <h3 className="font-display text-[clamp(1.35rem,1.62vw,1.85rem)] font-extrabold leading-[1.02] tracking-[-0.02em]">{p.name}</h3>
              <p className="mt-2 font-mono text-[0.75rem] opacity-80">{month(p.started)} · {p.platform}</p>
              <p className="mt-4 text-[0.95rem] leading-relaxed opacity-90">{p.summary}</p>
              <p className="mt-4 font-mono text-[0.72rem] leading-relaxed opacity-75">{p.stack.join(' · ')}</p>
              <div className="mt-auto flex flex-wrap gap-2 pt-6">
                <button type="button" onClick={e => { e.stopPropagation(); onOpen() }}
                  className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-white px-4 text-sm font-semibold text-[#0A1124] transition-transform hover:scale-[1.03]">
                  Walkthrough · {shots[p.shots]?.length ?? 0} screens
                </button>
                <a href={`https://github.com/${GITHUB}/${p.repo}`} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}
                  className="inline-flex h-10 items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold opacity-90 hover:opacity-100" style={{ borderColor: 'currentColor' }}>
                  Repository ↗
                </a>
              </div>
            </div>
            {cover && (
              <div className={`relative min-h-[12rem] flex-1 overflow-hidden rounded-xl bg-black/20 ${phone ? 'flex items-end justify-center pt-4' : ''}`}>
                <img src={`/shots/${p.shots}/${cover.file}`} alt={cover.title} width={cover.w} height={cover.h} loading="lazy"
                  className={phone ? 'h-full max-h-[26rem] w-auto rounded-t-lg object-cover object-top shadow-2xl' : 'absolute inset-0 h-full w-full object-cover object-left-top'} />
              </div>
            )}
          </motion.div>
        )}
      </div>
    </motion.li>
  )
}

export function Work() {
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState<Project | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const show = (p: Project) => { setOpen(p); requestAnimationFrame(() => dialog.current?.showModal()) }
  return (
    <Section id="work" title="Selected work" note="Eight systems from college, newest first by first commit. Open any one for a walkthrough of its real screens.">
      <ol className="flex flex-col gap-3 lg:h-[36rem] lg:flex-row" aria-label="Projects">
        {projects.map((p, i) => (
          <Panel key={p.repo} p={p} i={i} active={i === active} onActivate={() => setActive(i)} onOpen={() => show(p)} />
        ))}
      </ol>

      <dialog ref={dialog} onClose={() => setOpen(null)} aria-labelledby="wt-dialog-title"
        className="viewer m-auto max-h-[94vh] w-[min(96vw,72rem)] overflow-y-auto rounded-2xl border border-rule bg-paper p-0 text-ink">
        {open && (
          <div className="p-5 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="meta">{month(open.started)} · {open.platform}</p>
                <h3 id="wt-dialog-title" className="mt-1 font-display text-3xl font-extrabold tracking-tight">{open.name}</h3>
              </div>
              <button type="button" onClick={() => dialog.current?.close()} className="btn-quiet h-10 px-4 text-sm" autoFocus>Close</button>
            </div>
            <Walkthrough slug={open.shots} name={open.name} source={open.source} />
          </div>
        )}
      </dialog>
    </Section>
  )
}

export function Experience() {
  const e = experience
  const line = useRef<HTMLSpanElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!line.current || reducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(line.current, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: wrap.current, start: 'top 75%', end: 'bottom 60%', scrub: true } })
    }, wrap)
    return () => ctx.revert()
  }, [])
  return (
    <Section id="experience" title="Experience">
      <div ref={wrap} className="relative grid gap-8 pl-8 lg:grid-cols-12 lg:pl-0">
        <span aria-hidden="true" className="absolute left-0 top-2 h-full w-px bg-rule lg:left-[calc(33.333%-1px)]" />
        <span ref={line} aria-hidden="true" className="absolute left-0 top-2 h-full w-px origin-top bg-accent lg:left-[calc(33.333%-1px)]" />
        <div className="lg:col-span-4 lg:pr-12 lg:text-right">
          <p className="font-mono text-sm text-sky">{e.period}</p>
          <p className="meta mt-1">7 weeks · internship</p>
        </div>
        <article className="relative lg:col-span-8 lg:pl-12">
          <span aria-hidden="true" className="absolute -left-[2.3rem] top-2 h-3 w-3 rounded-full bg-accent ring-4 ring-paper lg:-left-[0.4rem]" />
          <div className="flex items-start gap-4">
            <img src="/img/concentrix.jpg" alt="" width={48} height={48} className="h-12 w-12 rounded-xl border border-rule object-cover" />
            <div>
              <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight lg:text-3xl">{e.role}</h3>
              <p className="text-muted">{e.org} · {e.site}</p>
            </div>
          </div>
          <p className="mt-5 max-w-[62ch] leading-relaxed text-ink/85">{e.summary}</p>
          <ul className="mt-5 max-w-[62ch] space-y-2.5">
            {e.duties.map(d => (
              <li key={d} className="grid grid-cols-[1.25rem_1fr] leading-relaxed"><span aria-hidden="true" className="mt-[0.6rem] h-1.5 w-1.5 rounded-full bg-sky" />{d}</li>
            ))}
          </ul>
        </article>
      </div>
    </Section>
  )
}

export function GitHubActivity() {
  return (
    <Section id="activity" title="GitHub" note={<>Live from <a className="link" href={`https://github.com/${GITHUB}`} target="_blank" rel="noreferrer">github.com/{GITHUB}</a>: contributions by year, the whole history in 3D, and the languages in my public code.</>}>
      <div className="surface p-4 sm:p-6"><Activity /></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8"><SkylinePanel /></div>
        <div className="surface p-6 lg:col-span-4">
          <h3 className="font-display text-lg font-extrabold uppercase tracking-tight">Top languages</h3>
          <p className="meta mt-1">Share of code in public repositories, {languages.generatedAt}</p>
          <ul className="mt-6 space-y-4">
            {languages.top.map((l, i) => (
              <li key={l.name}>
                <div className="flex items-baseline justify-between"><span className="font-semibold">{l.name}</span><span className="font-mono text-sm text-sky">{l.share}%</span></div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-rule">
                  <div className={`h-full rounded-full ${i === 0 ? 'bg-accent' : 'bg-sky/70'}`} style={{ width: `${Math.max(l.share, 1.5)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
}

export function Credentials() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [cert, setCert] = useState<Cert | null>(null)
  const url = (c: Cert) => `/certifications/${encodeURIComponent(c.file)}`
  const open = (c: Cert) => { setCert(c); dialog.current?.showModal() }

  return (
    <Section id="credentials" title="Credentials">
      <div className="grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h3 className="meta mb-4 uppercase">Certifications &amp; courses</h3>
          <ul className="divide-y divide-rule border-y border-rule">
            {certs.map(c => (
              <li key={c.file}>
                <button type="button" onClick={() => open(c)} aria-label={`View certificate: ${c.title}`}
                  className="group grid w-full items-baseline gap-x-6 gap-y-1 py-4 text-left transition-colors hover:bg-raised/50 sm:grid-cols-[5.5rem_1fr_auto] sm:px-3">
                  <span className="meta">{c.date}</span>
                  <span>
                    <span className="block font-semibold transition-colors group-hover:text-sky">{c.title}</span>
                    <span className="block text-sm text-muted">{c.issuer}</span>
                  </span>
                  <span aria-hidden="true" className="font-mono text-[0.75rem] text-muted transition-colors group-hover:text-sky">View ↗</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5">
          <h3 className="meta mb-4 uppercase">Education</h3>
          <ul className="space-y-4">
            {education.map(ed => (
              <li key={ed.school} className="surface p-6">
                <p className="meta text-sky">{ed.period}</p>
                <p className="mt-2 font-display text-lg font-extrabold uppercase leading-tight tracking-tight">{ed.school}</p>
                <p className="mt-1 text-sm text-muted">{ed.degree}</p>
                <ul className="mt-4 space-y-1.5 text-[0.9375rem]">
                  {ed.notes.map(n => <li key={n} className="grid grid-cols-[1.1rem_1fr]"><span aria-hidden="true" className="mt-[0.55rem] h-1 w-1 rounded-full bg-sky" />{n}</li>)}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <dialog ref={dialog} className="viewer m-auto h-[min(90vh,52rem)] w-[min(94vw,60rem)] overflow-hidden rounded-2xl border border-rule bg-raised p-0 text-ink"
        aria-labelledby="viewer-title" onClose={() => setCert(null)}>
        {cert && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-4 border-b border-rule px-5 py-3">
              <p id="viewer-title" className="truncate font-semibold">{cert.title}</p>
              <div className="flex shrink-0 items-center gap-4 text-sm">
                <a className="link" href={url(cert)} target="_blank" rel="noreferrer">Open PDF</a>
                <button type="button" onClick={() => dialog.current?.close()} className="link" autoFocus>Close</button>
              </div>
            </div>
            <iframe title={cert.title} src={`${url(cert)}#view=FitH&navpanes=0`} className="min-h-0 flex-1 bg-white" />
          </div>
        )}
      </dialog>
    </Section>
  )
}
