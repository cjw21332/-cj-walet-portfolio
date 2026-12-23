import { useEffect, useRef, useState, type ReactNode } from 'react'
import Activity from '../components/Activity'
import Contact from '../components/Contact'
import Header, { Footer, glide } from '../components/Header'
import { Icon } from '../components/Icons'
import ScreensDialog, { screensOf } from '../components/ScreensDialog'
import Stage, { history } from '../components/Stage'
import { certs, codeUrl, CV, education, EMAIL, experience, GITHUB, projects, skills, type Cert } from '../data/content'
import languages from '../data/languages.json'
import { month } from '../lib/calendar'
import { lockScroll } from '../lib/scroll'

const active = history.filter(d => d.count).length, total = history.reduce((n, d) => n + d.count, 0)

/** The rendered picture of a stop, used when the live scene is not running. */
function Still({ n, shade }: { n: string | number; shade: string }) {
  return (
    <div className="still absolute inset-0 overflow-hidden" aria-hidden="true">
      {(['night', 'day'] as const).map(t => (
        <picture key={t} className={t === 'day' ? 'only-day' : 'only-night'}>
          <source media="(max-aspect-ratio: 1/1)" srcSet={`/counter/still-${n}-${t}-tall.webp`} />
          <img src={`/counter/still-${n}-${t}-wide.webp`} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        </picture>
      ))}
      <div className={`shade ${shade}`} style={{ opacity: 1 }} />
    </div>
  )
}

function Hero() {
  return (
    <section id="top" data-view="0" className="hero relative flex min-h-[100svh] flex-col">
      <div className="page flex-1 pt-[clamp(5.4rem,13svh,8.5rem)] short:pt-[4.2rem]">
        <div data-panel className="max-w-[43rem] wide:w-[56%]">
          <h1 className="text-[clamp(2.1rem,0.7rem+7.2vw,4rem)] leading-[0.98] tracking-[-0.04em] wide:text-[clamp(2.55rem,1.1rem+4.6vw,5.1rem)] short:text-[2.15rem]">CJ Walet builds the software behind the counter</h1>
          <p className="mt-5 max-w-[35rem] text-[clamp(1.05rem,1rem+0.35vw,1.28rem)] leading-snug wide:mt-6 short:mt-3 short:text-[1rem]">
            I’m Charles James Walet, a web and mobile developer in Quezon City. Every stop along this counter is a system I’ve built, from a food stall’s till to a fitness app.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 wide:mt-8 short:mt-4">
            <a className="btn-primary" href="#work" onClick={glide(projects[0].slug)}>See the work <Icon name="right" /></a>
            <a className="btn-quiet" href={CV} download>Download CV</a>
            <a className="btn-quiet hidden sm:inline-flex" href={`mailto:${EMAIL}`}>Email me</a>
          </div>
        </div>
      </div>
      <p className="page pb-7 text-[1.02rem] font-semibold leading-snug on-floor"><span data-panel className="block max-w-[27rem]">Open to internships and entry-level developer roles. IT intern at Concentrix, Sep to Nov 2026. BSIT at Quezon City University, graduating 2027.</span></p>
    </section>
  )
}

function Work({ onScreens }: { onScreens: (slug: string) => void }) {
  return (
    <section id="work" aria-label="Work">
      <h2 className="sr-only">Eight systems, newest first</h2>
      <ol>
        {projects.map((p, i) => (
          <li key={p.slug} id={p.slug} data-view={i + 1} className="relative flex min-h-[100svh] items-end wide:min-h-[124svh] wide:items-center short:min-h-[135svh]">
            <Still n={i + 1} shade="shade-stop" />
            <div className="page relative">
              <article data-panel aria-labelledby={`${p.slug}-name`} className="pb-24 wide:w-[35%] wide:max-w-[27rem] wide:pb-10 short:w-[41%] short:pb-0 short:pt-10">
                <p className="meta">{month(p.started)}, {p.platform}</p>
                <h3 id={`${p.slug}-name`} className="mt-1.5 text-[clamp(1.75rem,1.1rem+2.5vw,3.1rem)] short:text-[1.6rem]"><a href={`/work/${p.slug}/`} className="hover:text-sky">{p.name}</a></h3>
                <p className="mt-3 text-[1.06rem] leading-snug wide:mt-4 wide:text-[1.14rem] short:mt-2 short:text-[0.98rem]">{p.line}</p>
                <p className="meta mt-3 hidden wide:block short:hidden">{p.stack.join(', ')}</p>
                <div className="mt-4 flex flex-wrap items-center gap-1.5 sm:gap-2.5 wide:mt-6 short:mt-3">
                  <a className="btn-primary px-3 sm:px-5" href={`/work/${p.slug}/`}>How it works <Icon name="right" /></a>
                  <button type="button" className="btn-quiet px-3 sm:px-5" onClick={() => onScreens(p.slug)}><Icon name="screens" /> {screensOf(p.slug).length} screens</button>
                  <a className="code-link hidden h-11 w-11 place-items-center rounded text-ink/80 hover:bg-ink/10 hover:text-ink sm:grid" href={codeUrl(p)} aria-label={`${p.name} code on GitHub`} title="Code on GitHub"><Icon name="code" size={22} /></a>
                </div>
              </article>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Jump straight to any stop. With names it is laid out like the counter, older work to the left; without names (small screens) it fills left to right. */
function Strip({ stop }: { stop: number }) {
  return (
    <nav aria-label="Stops along the counter" className={`strip short:hidden fixed inset-x-0 bottom-0 z-30 transition-opacity duration-300 ${stop ? '' : 'pointer-events-none opacity-0'}`} {...({ inert: stop ? undefined : '' } as object)}>
      <ol className="page flex pb-3 lg:flex-row-reverse">
        {projects.map((p, i) => {
          const on = i + 1 === stop
          return (
            <li key={p.slug} className="min-w-0 flex-1">
              <a href={`#${p.slug}`} onClick={glide(p.slug)} aria-current={on ? 'true' : undefined} aria-label={p.name}
                className={`flex h-12 flex-col justify-end gap-2 px-1 pb-1 text-[0.86rem] font-semibold leading-none transition-colors ${on ? 'text-ink' : 'text-ink/80 hover:text-ink'}`}>
                <span className="hidden truncate pt-1 lg:block">{p.name.replace(/ (Construction|Management System|Deparo Church)$/, '')}</span>
                <span className={`block h-[3px] rounded-full transition-colors ${on ? 'bg-lamp' : 'bg-ink/30'}`} />
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

function City() {
  return (
    <section id="github" data-view="9" aria-labelledby="city-title" className="relative min-h-[145svh]">
      <Still n="city" shade="shade-city" />
      <div className="page relative pt-[13svh]">
        <div data-panel className="max-w-[40rem]">
          <h2 id="city-title" className="title">The city outside is my GitHub history</h2>
          <p className="mt-3 max-w-[34rem] text-[1.1rem] leading-snug">Every tower is a day with contributions: {total} of them over {active} days since November 2024. The low roofs are the quiet days.</p>
        </div>
      </div>
    </section>
  )
}

function Section({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="section">
      <h2 id={`${id}-title`} className="title max-w-[18em]">{title}</h2>
      {intro && <p className="mt-4 max-w-[50rem] text-[1.12rem] leading-snug text-ink/85">{intro}</p>}
      <div className="mt-10">{children}</div>
    </section>
  )
}

function Calendar() {
  return (
    <Section id="contributions" title="The same days, year by year" intro={<>Counted by GitHub for <a className="link" href={`https://github.com/${GITHUB}`}>github.com/{GITHUB}</a>, private work included.</>}>
      <div className="grid grid-cols-1 gap-x-16 gap-y-12 xl:grid-cols-[53.5rem_minmax(0,1fr)]">
      <Activity />
      <div className="max-w-[46rem]">
        <h3 className="text-[1.3rem]">Languages in my public repositories</h3>
        <div className="mt-4 flex h-4 overflow-hidden rounded" aria-hidden="true">
          {languages.top.map((l, i) => <span key={l.name} className="border-r-2 border-paper bg-accent last:border-0" style={{ width: `${l.share}%`, opacity: 1 - i * 0.145 }} />)}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">{languages.top.map(l => <li key={l.name}><span className="font-semibold">{l.name}</span> <span className="meta">{l.share}%</span></li>)}</ul>
      </div>
      </div>
    </Section>
  )
}

function About() {
  const e = experience
  return (
    <Section id="about" title="I like software that meets a real place">
      <div className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] lg:gap-14">
        <img src="/img/portrait-720.webp" alt="CJ Walet in a dark suit and red tie" width={720} height={720} loading="lazy" className="aspect-square w-40 rounded-lg object-cover md:w-full" />
        <div className="max-w-[52rem] space-y-4 text-[1.12rem]">
          <p>The cashier who needs the change on screen before the customer asks. The site office tracking materials and payroll. The church staff who want every registration in Excel by the end of the day.</p>
          <p>I work in React and TypeScript at the front, with Flask, NestJS, Express or PHP behind it and MySQL or MongoDB underneath. I’m in my fourth year of BS Information Technology at Quezon City University.</p>
        </div>
      </div>
      <div className="mt-10 grid grid-cols-1 gap-x-14 gap-y-12 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1.1fr)]">
        <article>
          <h3 className="text-[1.5rem]">{e.role}, {e.org}</h3>
          <p className="meta mt-2">{e.period}, {e.site}</p>
          <p className="mt-3 max-w-[42rem]">{e.summary}</p>
          <ul className="mt-4 max-w-[42rem] list-disc space-y-1.5 pl-5 marker:text-sky">{e.duties.map(d => <li key={d}>{d}</li>)}</ul>
        </article>
        <div className="space-y-9 xl:contents">
          {education.map(s => (
            <article key={s.school} className="xl:!mt-0">
              <h3 className="text-[1.5rem]">{s.school}</h3>
              <p className="meta mt-2">{s.period}</p>
              <p className="mt-3">{s.degree}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-sky">{s.notes.map(n => <li key={n}>{n}</li>)}</ul>
            </article>
          ))}
        </div>
      </div>
    </Section>
  )
}

const norm = (s: string) => s.toLowerCase().replace(/ (8|atlas)$/, '').replace('html & css', 'css')
const uses = (skill: string) => projects.map(p => p.stack.some(s => norm(s) === norm(skill)))
const rows = skills.map(g => ({ ...g, used: g.items.map(name => ({ name, in: uses(name) })).filter(r => r.in.some(Boolean)) }))
const used = rows.filter(g => g.used.length), right = ['Backend', 'Data', 'Tools'], halves = [used.filter(g => !right.includes(g.group)), used.filter(g => right.includes(g.group))]
const others = skills.flatMap(g => g.items).filter(s => !uses(s).some(Boolean))

function Skills() {
  return (
    <Section id="skills" title="What the eight systems are made of" intro="A dot means the technology is in that project’s code. Names link to how each one works.">
      <div className="grid grid-cols-1 gap-x-16 gap-y-10 xl:grid-cols-2">
        {halves.map(half => (
          <div key={half[0].group} className="relative -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <table className="skills w-full min-w-[21rem] border-collapse text-left">
              <caption className="sr-only">{half.map(g => g.group).join(', ')} by project</caption>
              <thead>
                <tr>
                  <th scope="col" className="w-[7.4rem] sm:w-44"><span className="sr-only">Technology</span></th>
                  {projects.map(p => <th key={p.slug} scope="col" className="h-[6.9rem] align-bottom font-semibold"><a href={`/work/${p.slug}/`} className="link mx-auto block w-max whitespace-nowrap [writing-mode:vertical-rl] rotate-180 pt-1 text-[0.95rem] leading-tight">{p.name.replace(/ (Construction|Management System|Deparo Church)$/, '')}</a></th>)}
                </tr>
              </thead>
              {half.map(g => (
                <tbody key={g.group}>
                  <tr><th scope="rowgroup" colSpan={9} className="meta pb-1 pt-3">{g.group}</th></tr>
                  {g.used.map(r => (
                    <tr key={r.name} className="border-t border-rule/70 transition-colors hover:bg-raised">
                      <th scope="row" className="pb-1 pr-3 pt-1.5 font-semibold leading-tight">{r.name}</th>
                      {r.in.map((on, i) => <td key={i} className="text-center">{on ? <><span aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-accent align-middle" /><span className="sr-only">Yes</span></> : <span className="sr-only">No</span>}</td>)}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        ))}
      </div>
      <p className="mt-6"><strong className="font-semibold">Also used in coursework and tooling:</strong> {others.join(', ')}.</p>
    </Section>
  )
}

function Credentials() {
  const dialog = useRef<HTMLDialogElement>(null), [cert, setCert] = useState<Cert | null>(null)
  useEffect(() => { if (!cert) return; dialog.current?.showModal(); lockScroll(true); return () => lockScroll(false) }, [cert])
  return (
    <Section id="credentials" title="Courses and certificates" intro="Completion certificates, each one readable here.">
      <ul className="grid grid-cols-1 gap-x-12 md:grid-cols-2">
        {certs.map(c => (
          <li key={c.file} className="border-t border-rule">
            <button type="button" onClick={() => setCert(c)} className="group flex w-full items-center gap-5 py-4 text-left">
              <img src={`/certificates/${c.image}-small.webp`} alt="" width={246} height={186} loading="lazy" className="h-[62px] w-[82px] shrink-0 rounded-sm bg-white object-cover" />
              <span className="min-w-0 flex-1 break-words"><span className="block font-semibold leading-snug group-hover:text-sky">{c.title}</span><span className="meta block leading-snug">{c.note}, {c.issuer}, {c.date}</span></span>
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} aria-labelledby="cert-title" onClose={() => setCert(null)} onClick={e => e.target === dialog.current && dialog.current?.close()} className="viewer m-auto max-h-[96dvh] w-[min(96vw,62rem)] max-w-none overflow-auto rounded-lg border border-rule bg-paper p-0 text-ink">
        {cert && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <h3 id="cert-title" className="min-w-0 flex-1 pt-1 text-[1.2rem]">{cert.title}</h3>
              <div className="flex gap-2"><a className="btn-quiet min-h-[2.75rem] px-4" href={`/certifications/${encodeURIComponent(cert.file)}`} target="_blank" rel="noreferrer">Open PDF <Icon name="out" /></a>
                <button type="button" className="btn-quiet min-h-[2.75rem] px-4" onClick={() => dialog.current?.close()} autoFocus><Icon name="close" /> Close</button></div>
            </div>
            <img src={`/certificates/${cert.image}.webp`} alt={`${cert.note}: ${cert.title}. ${cert.issuer}, awarded to Charles James Walet.`} width={1400} height={1082} className="w-full bg-white" />
          </>
        )}
      </dialog>
    </Section>
  )
}

function Closing() {
  return (
    <section data-view="0" data-closing aria-label="Goodbye" className="relative flex min-h-[100svh] flex-col justify-between">
      <Still n="closing" shade="shade-hero" />
      <div className="page relative pt-[clamp(6rem,16svh,10rem)]"><div data-panel className="max-w-[40rem]">
        <p className="title font-extrabold leading-none tracking-[-0.03em]" lang="fil">Salamat sa pagdaan.</p>
        <p className="mt-3 text-[1.15rem] leading-snug">Thanks for stopping by. The counter closes, the inbox stays open.</p>
        <p className="mt-6"><a className="btn-primary" href={`mailto:${EMAIL}`}><Icon name="mail" /> Email me</a></p>
      </div></div>
      <div data-panel className="foot-shade relative"><Footer /></div>
    </section>
  )
}

export default function Home() {
  const [open, setOpen] = useState<string | null>(null), [stop, setStop] = useState(0)
  return (
    <>
      <a href={`#${projects[0].slug}`} onClick={glide(projects[0].slug)} className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-ink focus:px-4 focus:pb-2 focus:pt-3 focus:font-semibold focus:text-paper">Skip to work</a>
      <Stage onScreen={setOpen} onStop={setStop} />
      <Header home />
      <div id="smooth-wrapper" className="floats relative z-10"><div id="smooth-content">
        <main>
          <Hero />
          <Work onScreens={setOpen} />
          <City />
          <div className="solid relative bg-paper"><Calendar /><About /><Skills /><Credentials /><Contact /></div>
        </main>
        <Closing />
      </div></div>
      <Strip stop={stop} />
      <ScreensDialog slug={open} onClose={() => setOpen(null)} />
    </>
  )
}
