import { useRef, useState, type ReactNode } from 'react'
import { certs, education, experience, GITHUB, projects, skills, type Cert } from '../data/content'
import Activity from './Activity'
import Walkthrough from './Walkthrough'

const month = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })

function Section({ id, title, note, children }: { id: string; title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="section">
      <div className="section-head">
        <div className="lg:sticky lg:top-24">
          <h2 id={`${id}-title`} className="text-[1.375rem] font-semibold leading-tight tracking-[-0.01em]">{title}</h2>
          {note && <p className="meta mt-2 max-w-[18rem] leading-relaxed">{note}</p>}
        </div>
      </div>
      <div className="section-body">{children}</div>
    </section>
  )
}

const Arrow = () => <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-0.5">↗</span>

export function Work() {
  return (
    <Section id="work" title="Work" note="Eight systems from college, newest first. Each date is the repository’s first commit on GitHub.">
      <ol className="border-b border-rule">
        {projects.map(p => (
          <li key={p.repo} className="grid gap-x-8 gap-y-3 border-t border-rule py-8 first:border-t-0 first:pt-0 md:grid-cols-[8rem_1fr]">
            <p className="meta leading-relaxed">
              <time dateTime={p.started}>{month(p.started)}</time>
              <br />
              {p.platform}
            </p>
            <div className="min-w-0">
              <h3 className="text-xl font-semibold tracking-[-0.01em]">{p.name}</h3>
              <p className="mt-2 max-w-[62ch] leading-relaxed">{p.summary}</p>
              <p className="meta mt-3">{p.stack.join(' · ')}</p>
              <a className="group meta mt-3 inline-flex gap-1 text-ink hover:text-accent" href={`https://github.com/${GITHUB}/${p.repo}`} target="_blank" rel="noreferrer">
                github.com/{GITHUB}/{p.repo} <Arrow />
              </a>
              <Walkthrough slug={p.shots} name={p.name} source={p.source} />
            </div>
          </li>
        ))}
      </ol>
    </Section>
  )
}

export function Experience() {
  const e = experience
  return (
    <Section id="experience" title="Experience">
      <article className="grid gap-x-8 gap-y-3 md:grid-cols-[8rem_1fr]">
        <p className="meta leading-relaxed">{e.period}<br />7 weeks</p>
        <div>
          <div className="flex items-start gap-4">
            <img src="/img/concentrix.jpg" alt="" width={44} height={44} className="h-11 w-11 rounded-[3px] border border-rule object-cover" />
            <div>
              <h3 className="text-xl font-semibold tracking-[-0.01em]">{e.role}</h3>
              <p className="text-muted">{e.org} · {e.site}</p>
            </div>
          </div>
          <p className="mt-4 max-w-[62ch] leading-relaxed">{e.summary}</p>
          <ul className="mt-4 max-w-[62ch] space-y-2">
            {e.duties.map(d => (
              <li key={d} className="grid grid-cols-[1rem_1fr] leading-relaxed"><span aria-hidden="true" className="text-accent">–</span>{d}</li>
            ))}
          </ul>
        </div>
      </article>
    </Section>
  )
}

export function GitHubActivity() {
  return (
    <Section id="activity" title="GitHub" note={<>Contributions on <a className="link" href={`https://github.com/${GITHUB}`} target="_blank" rel="noreferrer">github.com/{GITHUB}</a>, public and private, by year since the account opened in November 2024.</>}>
      <Activity />
    </Section>
  )
}

export function Skills() {
  return (
    <Section id="skills" title="Skills" note="What the projects above are built with.">
      <dl className="divide-y divide-rule border-y border-rule">
        {skills.map(s => (
          <div key={s.group} className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-8">
            <dt className="meta pt-[3px]">{s.group}</dt>
            <dd className="leading-relaxed">{s.items.join(', ')}</dd>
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
      <h3 className="meta mb-3">Certifications &amp; courses</h3>
      <ul className="divide-y divide-rule border-y border-rule">
        {certs.map(c => (
          <li key={c.file} className="grid items-baseline gap-x-8 gap-y-1 py-3 sm:grid-cols-[8rem_1fr_auto]">
            <span className="meta">{c.date}</span>
            <div>
              <p className="font-medium">{c.title}</p>
              <p className="text-sm text-muted">{c.issuer}</p>
            </div>
            <button type="button" onClick={() => open(c)} aria-label={`View certificate: ${c.title}`} className="justify-self-start text-sm underline decoration-rule underline-offset-[3px] hover:decoration-accent sm:justify-self-end">
              View certificate
            </button>
          </li>
        ))}
      </ul>

      <h3 className="meta mb-3 mt-12">Education</h3>
      <ul className="divide-y divide-rule border-y border-rule">
        {education.map(ed => (
          <li key={ed.school} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[8rem_1fr]">
            <span className="meta">{ed.period}</span>
            <div>
              <p className="font-medium">{ed.degree}</p>
              <p className="text-sm text-muted">{ed.school}</p>
              <ul className="mt-2 space-y-1 text-[0.9375rem]">
                {ed.notes.map(n => <li key={n}>{n}</li>)}
              </ul>
            </div>
          </li>
        ))}
      </ul>

      <dialog ref={dialog} className="viewer m-auto h-[min(90vh,52rem)] w-[min(94vw,60rem)] rounded-[4px] border border-rule bg-raised p-0 text-ink backdrop:bg-black/40"
        aria-labelledby="viewer-title" onClose={() => setCert(null)}>
        {cert && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-4 border-b border-rule px-4 py-3">
              <p id="viewer-title" className="truncate font-medium">{cert.title}</p>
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
