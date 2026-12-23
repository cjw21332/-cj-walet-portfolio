import { useState } from 'react'
import Header, { Footer } from '../components/Header'
import { Icon } from '../components/Icons'
import ScreensDialog, { screensOf, shot } from '../components/ScreensDialog'
import cases from '../data/cases.json'
import { codeUrl, projects } from '../data/content'
import { month } from '../lib/calendar'

type Case = (typeof cases)['tristone']
const H = 104, GAP_Y = 26, FULL = 1240
const rem = (px: number) => `${px / 16}rem`

/** Columns follow the direction of the calls: whatever starts the work is on the left. */
function place(c: Case) {
  const depth: Record<string, number> = {}, to = new Set(c.links.map(l => l.to)), roots = c.parts.filter(p => !to.has(p.id))
  const visit = (id: string, d: number, seen: string[]) => { if (seen.includes(id) || (depth[id] ?? -1) >= d) return; depth[id] = d; c.links.filter(l => l.from === id).forEach(l => visit(l.to, d + 1, [...seen, id])) }
  ;(roots.length ? roots : c.parts.slice(0, 1)).forEach(p => visit(p.id, 0, []))
  const cols: Case['parts'][] = []
  c.parts.forEach(p => { (cols[depth[p.id] ?? 0] ??= []).push(p) })
  const W = cols.length > 4 ? 172 : 208, GAP_X = Math.min(148, Math.max(40, (FULL - cols.length * W) / (cols.length - 1))) // long chains squeeze to fit the page
  const rows = Math.max(...cols.map(x => x?.length ?? 0)), full = rows * (H + GAP_Y) - GAP_Y, at: Record<string, { x: number; y: number }> = {}
  cols.forEach((col, i) => col?.forEach((p, j) => { at[p.id] = { x: i * (W + GAP_X), y: (full - (col.length * (H + GAP_Y) - GAP_Y)) / 2 + j * (H + GAP_Y) } }))
  return { at, W, width: cols.length * (W + GAP_X) - GAP_X, height: full }
}

function Diagram({ c }: { c: Case }) {
  const { at, W, width, height } = place(c)
  return (
    <div className="hidden overflow-x-auto pb-3 md:block" tabIndex={0} role="group" aria-label="How the parts connect. The same information is in the list below.">
      <div className="relative" style={{ width: rem(width), height: rem(height) }}>
        <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 h-full w-full text-sky" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
          <defs><marker id="tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1l6 3-6 3" fill="none" stroke="currentColor" strokeWidth="1.5" /></marker></defs>
          {c.links.map((l, i) => {
            const a = at[l.from], b = at[l.to]; if (!a || !b) return null
            const same = a.x === b.x, x1 = same ? a.x + W / 2 : a.x < b.x ? a.x + W : a.x, x2 = same ? b.x + W / 2 : a.x < b.x ? b.x : b.x + W, y1 = same ? (a.y < b.y ? a.y + H : a.y) : a.y + H / 2, y2 = same ? (a.y < b.y ? b.y : b.y + H) : b.y + H / 2, m = (x1 + x2) / 2
            return <path key={i} d={same ? `M${x1} ${y1}V${y2}` : `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2 - (a.x < b.x ? 3 : -3)} ${y2}`} markerEnd="url(#tip)" />
          })}
        </svg>
        {c.parts.map(p => <div key={p.id} className="absolute flex flex-col justify-center rounded border border-rule bg-raised px-4 pt-1" style={{ left: rem(at[p.id].x), top: rem(at[p.id].y), width: rem(W), height: rem(H) }}><strong className="font-semibold leading-tight">{p.name}</strong><span className="meta mt-1 line-clamp-2 leading-tight">{p.tech}</span></div>)}
      </div>
    </div>
  )
}

export default function CasePage({ slug }: { slug: string }) {
  const i = projects.findIndex(p => p.slug === slug), p = projects[i], next = projects[(i + 1) % projects.length], c = (cases as Record<string, Case>)[slug], screens = screensOf(slug), name = Object.fromEntries(c.parts.map(x => [x.id, x.name]))
  const [open, setOpen] = useState<number | null>(null)
  return (
    <>
      <Header />
      <main className="pt-16">
        <div className="page grid grid-cols-1 items-center gap-x-14 gap-y-8 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:py-8">
          <div>
            <p className="meta"><a className="link" href="/work/">All work</a></p>
            <h1 className="mt-3 text-[clamp(2.4rem,1.2rem+4vw,4.6rem)] leading-[0.98] tracking-[-0.038em]">{p.name}</h1>
            <p className="mt-5 max-w-[38rem] text-[1.2rem] leading-snug">{p.summary}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a className="btn-primary" href={codeUrl(p)}><Icon name="code" /> Read the code</a>
              <button type="button" className="btn-quiet" onClick={() => setOpen(0)}><Icon name="screens" /> {screens.length} screens</button>
            </div>
          <dl className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] break-words gap-x-6 gap-y-2.5 mt-8 border-t border-rule pt-5">
            {[['First commit', month(p.started)], ['Runs on', p.platform], ['Built with', p.stack.join(', ')], ...c.numbers.slice(0, 3).map(n => [n.label, n.value])].map(([k, v]) => <div key={k} className="contents"><dt className="meta pt-0.5">{k}</dt><dd className="leading-snug">{v}</dd></div>)}
          </dl>
          </div>
          <div>
          {(['night', 'day'] as const).map(t => <img key={t} src={`/counter/still-${i + 1}-${t}-wide.webp`} alt={`${p.name} running on its counter, drawn in 3D`} width={1600} height={1000} {...(t === 'night' ? { fetchpriority: 'high' } : {})} loading={t === 'night' ? undefined : 'lazy'} className={`aspect-[16/9] w-full rounded-lg object-cover object-[50%_70%] lg:aspect-auto lg:h-[clamp(26rem,calc(100svh-8rem),56rem)] lg:object-[67%_50%] ${t === 'day' ? 'only-day' : 'only-night'}`} />)}
        </div>
        </div>

        <section aria-labelledby="does" className="section grid grid-cols-1 gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)]">
          <h2 id="does" className="title">What it does</h2>
          <ul className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">{c.does.map(f => <li key={f.text} className="border-t border-rule py-3.5 leading-snug">{f.text}</li>)}</ul>
        </section>

        <section aria-labelledby="parts" className="border-y border-rule bg-raised/40"><div className="section">
          <h2 id="parts" className="title">How it fits together</h2>
          <div className="mt-10"><Diagram c={c} /></div>
          <ul className="mt-8 grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
            {c.parts.map(x => <li key={x.id} className="leading-snug"><strong className="font-semibold">{x.name}</strong> <span className="meta">{x.tech}</span><br />{x.job}.{c.links.filter(l => l.from === x.id).map(l => <span key={l.to} className="block text-muted">To {name[l.to]}: {l.says}.</span>)}</li>)}
          </ul>
        </div></section>

        <section aria-labelledby="decisions" className="section">
          <h2 id="decisions" className="title">Decisions worth asking about</h2>
          <ol className="mt-10 space-y-16 lg:mt-14">
            {c.decisions.map(d => (
              <li key={d.title} className="grid grid-cols-1 gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)]">
                <div><h3 className="text-[1.55rem]">{d.title}</h3><p className="mt-4">{d.problem}</p><p className="mt-3 text-ink/80">{d.choice}</p></div>
                <figure className="min-w-0 self-start overflow-hidden rounded-lg border border-rule bg-raised">
                  <pre tabIndex={0} aria-label={`Code from ${d.file}`} className="overflow-x-auto py-4 font-mono text-[0.83rem] leading-[1.65]"><code>{d.code.split('\n').map((l, n) => <span key={n} className="flex pr-5"><span aria-hidden="true" className="mr-4 w-12 shrink-0 select-none text-right text-muted">{d.from + n}</span><span className={`min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] ${/^\s*(\/\/|#|\*|\/\*|--)/.test(l) ? 'text-muted' : ''}`}>{l || ' '}</span></span>)}</code></pre>
                  <figcaption className="border-t border-rule px-4 pb-2 pt-3"><a className="link meta break-all" href={d.href}>{d.file}, lines {d.from} to {d.to}</a></figcaption>
                </figure>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="screens" className="border-y border-rule bg-raised/40"><div className="section">
          <h2 id="screens" className="title">Every screen, in order</h2>
          <p className="mt-4 text-[1.12rem]">Captured {p.source}.</p>
          <ol className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {screens.map((s, n) => (
              <li key={s.file}>
                <button type="button" onClick={() => setOpen(n)} aria-label={`Enlarge: ${s.title}`} className="block aspect-[16/10] w-full overflow-hidden rounded border border-rule bg-raised transition-colors hover:border-sky"><img src={shot(slug, s.file)} alt="" width={s.w} height={s.h} loading="lazy" decoding="async" className={`h-full w-full ${s.h > s.w ? 'object-contain' : 'object-cover object-top'}`} /></button>
                <h3 className="mt-4 text-[1.18rem] tracking-[-0.015em]">{s.title}</h3><p className="mt-1.5 text-[1rem] leading-snug text-ink/80">{s.caption}</p>
              </li>
            ))}
          </ol>
        </div></section>

        <section aria-labelledby="limits" className="section grid grid-cols-1 gap-x-14 gap-y-10 lg:grid-cols-2">
          <div><h2 id="limits" className="title">What it doesn’t do yet</h2><ul className="mt-6 list-disc space-y-3 pl-5 marker:text-sky">{c.limits.map(l => <li key={l}>{l}</li>)}</ul></div>
          <div><h2 className="title">How it’s tested</h2><p className="mt-6">{c.tests}</p></div>
        </section>

        <a href={`/work/${next.slug}/`} className="group block border-t border-rule bg-raised/40 transition-colors hover:bg-raised"><div className="page flex items-center justify-between gap-6 py-12"><span className="min-w-0"><span className="meta block">Next along the counter</span><span className="title mt-1 block font-extrabold leading-none tracking-[-0.03em]">{next.name}</span></span><Icon name="right" size={40} /></div></a>
      </main>
      <Footer />
      <ScreensDialog slug={open === null ? null : slug} start={open ?? 0} onClose={() => setOpen(null)} />
    </>
  )
}
