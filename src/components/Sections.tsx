import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { certs, education, experience, GITHUB, projects, skills, type Cert } from '../data/content'
import { gsap, reducedMotion, useScrubWords, useSplitReveal } from '../lib/motion'
import Activity from './Activity'
import Walkthrough from './Walkthrough'
import ProjectStrip from './ProjectStrip'
import languages from '../data/languages.json'

const month = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })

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

/** Opening statement between the hero and the work: words light up as the reader scrolls through it. */
export function Statement() {
  const p = useRef<HTMLParagraphElement>(null)
  useScrubWords(p)
  return (
    <section aria-label="About" className="page py-28 lg:py-44">
      <p ref={p} className="max-w-[60rem] font-display text-[clamp(1.7rem,4vw,3.4rem)] font-bold leading-[1.12] tracking-[-0.015em]">
        I turn the daily work behind a counter, a site office, a library desk and a parish registry into software people can run on.
        Eight systems so far, built for the web and for phones, from the database to the last button.
      </p>
    </section>
  )
}

/** The walkthrough tilts up out of 3D space as it reaches the reader, like a screen being set down on a desk. */
function Tilt({ children }: { children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!el.current || reducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(el.current, { rotateX: 24, scale: 0.9, y: 80, opacity: 0.3 }, {
        rotateX: 0, scale: 1, y: 0, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: el.current, start: 'top 95%', end: 'top 45%', scrub: 0.6 },
      })
    }, el)
    return () => ctx.revert()
  }, [])
  return (
    <div style={{ perspective: '1400px' }}>
      <div ref={el} style={{ transformOrigin: '50% 100%', willChange: 'transform' }}>{children}</div>
    </div>
  )
}

function ProjectTitle({ children }: { children: ReactNode }) {
  const h = useRef<HTMLHeadingElement>(null)
  useSplitReveal(h, { type: 'lines' })
  return <h3 ref={h} className="font-display text-[clamp(1.75rem,2.05vw,2.2rem)] font-extrabold leading-[1.02] tracking-[-0.02em]">{children}</h3>
}

export function Work() {
  return (
    <Section id="work" title="Selected work" note="Eight systems from college, newest first. Each date is the repository’s first commit on GitHub.">
      <div className="-mx-5 mb-28 sm:-mx-8 lg:-mx-12 lg:mb-40"><ProjectStrip /></div>
      <ol className="space-y-28 lg:space-y-40">
        {projects.map((p, i) => (
          <li key={p.repo} id={`p-${p.repo}`} className="grid scroll-mt-24 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-28">
                <p className="meta flex flex-wrap gap-x-3">
                  <span className="text-sky">{String(i + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}</span>
                  <time dateTime={p.started}>{month(p.started)}</time>
                  <span>{p.platform}</span>
                </p>
                <div className="mt-4"><ProjectTitle>{p.name}</ProjectTitle></div>
                <p className="mt-5 leading-relaxed text-ink/85">{p.summary}</p>
                <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Stack">
                  {p.stack.map(s => <li key={s} className="rounded-full border border-rule px-2.5 py-1 font-mono text-[0.72rem] text-muted">{s}</li>)}
                </ul>
                <a className="group mt-6 inline-flex items-center gap-2 font-mono text-[0.8rem] text-sky hover:text-ink" href={`https://github.com/${GITHUB}/${p.repo}`} target="_blank" rel="noreferrer">
                  github.com/{GITHUB}/{p.repo}
                  <span aria-hidden="true" className="inline-block transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
                </a>
              </div>
            </div>
            <div className="min-w-0 lg:col-span-8">
              <Tilt><Walkthrough slug={p.shots} name={p.name} source={p.source} /></Tilt>
            </div>
          </li>
        ))}
      </ol>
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
    <Section id="activity" title="GitHub" note={<>Contributions on <a className="link" href={`https://github.com/${GITHUB}`} target="_blank" rel="noreferrer">github.com/{GITHUB}</a>, public and private, by year since the account opened in November 2024.</>}>
      <div className="surface p-4 sm:p-6"><Activity /></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="surface p-6 lg:col-span-12">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h3 className="font-display text-lg font-extrabold uppercase tracking-tight">Top languages</h3>
            <p className="meta">Share of code in {languages.scope}, {languages.generatedAt}</p>
          </div>
          <ul className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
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

export function Skills() {
  return (
    <Section id="skills" title="Skills" note="What the projects above are built with.">
      <dl className="grid gap-px overflow-hidden rounded-2xl border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-3 [&>*:last-child]:sm:col-span-2 lg:[&>*:last-child]:col-span-2">
        {skills.map(s => (
          <div key={s.group} className="bg-paper p-6 transition-colors hover:bg-raised">
            <dt className="font-display text-lg font-extrabold uppercase tracking-tight text-sky">{s.group}</dt>
            <dd className="mt-4">
              <ul className="flex flex-wrap gap-1.5">
                {s.items.map(it => <li key={it} className="rounded-full bg-raised px-3 py-1 text-[0.85rem]">{it}</li>)}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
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
