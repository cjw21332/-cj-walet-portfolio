import { useRef, type MouseEvent } from 'react'
import { CV } from '../data/content'
import { scrollToId } from '../lib/scroll'
import { setMotion, toggleLight, useLight, useMotionOff } from '../lib/theme'
import { Icon } from './Icons'

const LINKS = [['work', 'Work'], ['github', 'GitHub'], ['about', 'About'], ['skills', 'Skills'], ['contact', 'Contact']] as const

/** On the home page, links glide to their section. Elsewhere they are ordinary links back to it. */
export const glide = (id: string) => (e: MouseEvent) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || !document.getElementById(id)) return
  e.preventDefault(); history.replaceState(null, '', id === 'top' ? location.pathname : `#${id}`); scrollToId(id)
}

export default function Header({ home = false }: { home?: boolean }) {
  const light = useLight(), still = useMotionOff(), menu = useRef<HTMLDialogElement>(null)
  const tool = 'grid h-[44px] w-[44px] shrink-0 place-items-center rounded text-ink/80 transition-colors hover:bg-ink/10 hover:text-ink'
  return (
    <header className={`site-header fixed inset-x-0 top-0 z-40 ${home ? '' : 'is-solid'}`}>
      <div className="page flex h-16 items-center justify-between gap-4">
        <a href={home ? '#top' : '/'} onClick={home ? glide('top') : undefined} className="-ml-1 min-w-0 truncate rounded px-1 pt-1 text-[1.3rem] font-extrabold tracking-[-0.03em]">CJ Walet</a>
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {LINKS.map(([id, label]) => (
              <li key={id}><a href={home ? `#${id}` : `/#${id}`} onClick={home ? glide(id) : undefined} className="block rounded px-3 pb-2 pt-2.5 text-[1rem] font-semibold leading-none text-ink/85 transition-colors hover:bg-ink/10 hover:text-ink">{label}</a></li>
            ))}
            <li><a href={CV} download className="block rounded px-3 pb-2 pt-2.5 text-[1rem] font-semibold leading-none text-ink/85 transition-colors hover:bg-ink/10 hover:text-ink">CV</a></li>
          </ul>
        </nav>
        <div className="-mr-2 flex items-center">
          <button type="button" className={tool} onClick={() => setMotion(still)} aria-label={still ? 'Turn motion on' : 'Turn motion off'} title={still ? 'Turn motion on' : 'Turn motion off'}><Icon name={still ? 'play' : 'pause'} /></button>
          <button type="button" className={tool} onClick={toggleLight} aria-label={light ? 'Switch to evening' : 'Switch to morning'} title={light ? 'Switch to evening' : 'Switch to morning'}><Icon name={light ? 'moon' : 'sun'} /></button>
          <button type="button" className={`${tool} md:hidden`} onClick={() => menu.current?.showModal()} aria-label="Open menu" aria-haspopup="dialog"><Icon name="menu" size={22} /></button>
        </div>
      </div>
      <dialog ref={menu} aria-label="Menu" className="viewer m-0 h-[100dvh] max-h-none w-screen max-w-none bg-paper p-0 text-ink" onClick={e => (e.target as HTMLElement).closest('a') && menu.current?.close()}>
        <div className="page flex h-16 items-center justify-between"><span className="pt-1 text-[1.3rem] font-extrabold tracking-[-0.03em]">CJ Walet</span>
          <button type="button" className={`${tool} -mr-2`} onClick={() => menu.current?.close()} aria-label="Close menu"><Icon name="close" size={22} /></button></div>
        <ul className="page mt-6 space-y-1">
          {LINKS.map(([id, label]) => <li key={id}><a href={home ? `#${id}` : `/#${id}`} onClick={home ? e => { menu.current?.close(); glide(id)(e) } : undefined} className="block py-2.5 text-[2.3rem] font-extrabold leading-none tracking-[-0.03em]">{label}</a></li>)}
          <li><a href={CV} download className="block py-2.5 text-[2.3rem] font-extrabold leading-none tracking-[-0.03em]">CV</a></li>
        </ul>
      </dialog>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="page flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-rule py-8">
      <p className="meta">© 2026 Charles James Walet, Quezon City</p>
      <p className="meta flex gap-5"><a className="link" href="/work/">All work</a><a className="link" href={CV} download>CV</a><a className="link" href="https://github.com/cjw21332">GitHub</a></p>
    </footer>
  )
}
