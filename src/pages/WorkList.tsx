import Header, { Footer } from '../components/Header'
import { Icon } from '../components/Icons'
import { codeUrl, projects } from '../data/content'
import { month } from '../lib/calendar'

export default function WorkList() {
  return (
    <>
      <Header />
      <main className="page pb-24 pt-28 lg:pt-36">
        <h1 className="title">All eight systems, newest first</h1>
        <p className="mt-4 max-w-[40rem] text-[1.12rem] leading-snug">Dates are each repository’s first commit. Every page shows the screens, how the parts connect, the code behind the main decisions, and what is still missing.</p>
        <ol className="mt-12 border-b border-rule">
          {projects.map((p, i) => (
            <li key={p.slug} className="grid grid-cols-1 gap-x-10 gap-y-4 border-t border-rule py-8 md:grid-cols-[17rem_minmax(0,1fr)]">
              <a href={`/work/${p.slug}/`} tabIndex={-1} aria-hidden="true">{(['night', 'day'] as const).map(t => <img key={t} src={`/counter/still-${i + 1}-${t}-wide.webp`} alt="" width={1600} height={1000} loading="lazy" className={`aspect-[16/10] w-full rounded object-cover ${t === 'day' ? 'only-day' : 'only-night'}`} />)}</a>
              <div>
                <h2 className="text-[1.75rem]"><a className="hover:text-sky" href={`/work/${p.slug}/`}>{p.name}</a></h2>
                <p className="meta mt-1.5">{month(p.started)}, {p.platform}</p>
                <p className="mt-3 max-w-[44rem] leading-snug">{p.line}</p>
                <p className="meta mt-3">{p.stack.join(', ')}</p>
                <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 font-semibold"><a className="link inline-flex items-center gap-1.5" href={`/work/${p.slug}/`}>How it works <Icon name="right" size={17} /></a><a className="link inline-flex items-center gap-1.5" href={codeUrl(p)}><Icon name="code" size={18} /> Code</a></p>
              </div>
            </li>
          ))}
        </ol>
      </main>
      <Footer />
    </>
  )
}
