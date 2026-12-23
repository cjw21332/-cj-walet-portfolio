import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import walkthroughs from '../data/walkthroughs.json'
import { projects } from '../data/content'
import { lockScroll } from '../lib/scroll'
import { Icon } from './Icons'

export type Screen = { file: string; title: string; caption: string; w: number; h: number }
export const screensOf = (slug: string) => (walkthroughs as Record<string, Screen[]>)[slug] ?? []
export const shot = (slug: string, file: string) => `/shots/${slug}/${file.replace(/\.\w+$/, '.webp')}`

/** Every captured screen of one project, one at a time. Arrow keys work. */
export default function ScreensDialog({ slug, start = 0, onClose }: { slug: string | null; start?: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), strip = useRef<HTMLOListElement>(null)
  const [i, setI] = useState(start)
  const project = projects.find(p => p.slug === slug), screens = slug ? screensOf(slug) : [], s = screens[i]

  useEffect(() => { if (!slug) return; setI(start); dialog.current?.showModal(); lockScroll(true); return () => lockScroll(false) }, [slug, start])
  useEffect(() => { strip.current?.children[i]?.scrollIntoView({ block: 'nearest', inline: 'center' }); if (slug && screens[i + 1]) new Image().src = shot(slug, screens[i + 1].file) }, [i, slug])

  const go = (n: number) => setI(Math.min(screens.length - 1, Math.max(0, n)))
  const keys = (e: KeyboardEvent) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); go(i + d) } }
  const arrow = 'grid h-11 w-11 place-items-center rounded border border-rule transition-colors hover:border-ink aria-disabled:opacity-35 aria-disabled:hover:border-rule'
  return (
    <dialog ref={dialog} onClose={onClose} onKeyDown={keys} aria-labelledby="screens-title" onClick={e => e.target === dialog.current && dialog.current?.close()}
      className="viewer screens m-auto h-[min(96dvh,62rem)] max-h-none w-[min(97vw,84rem)] max-w-none overflow-hidden overscroll-contain rounded-lg border border-rule bg-paper p-0 text-ink">
      {project && s && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <h2 id="screens-title" className="min-w-0 truncate pt-1 text-[1.35rem]">{project.name}</h2>
            <button type="button" className="btn-quiet min-h-[2.75rem] px-4" onClick={() => dialog.current?.close()} autoFocus><Icon name="close" /> Close</button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto bg-black/25 p-3 sm:p-5">
            <img key={s.file} src={shot(slug!, s.file)} alt={s.caption} width={s.w} height={s.h} className={`mx-auto rounded ${s.h > s.w ? 'h-full w-auto object-contain' : 'max-h-full w-auto object-contain'}`} />
          </div>
          <div className="grid grid-cols-1 gap-3 px-4 py-4 sm:grid-cols-[1fr_auto] sm:gap-8 sm:px-6">
            <p aria-live="polite" className="min-h-[4.6rem] max-w-[72ch] text-[1rem] leading-snug sm:min-h-0"><strong className="font-semibold">{s.title}.</strong> {s.caption}</p>
            <div className="flex items-center gap-2">
              <span className="meta mr-1 whitespace-nowrap">{i + 1} of {screens.length}</span>
              <button type="button" className={arrow} onClick={() => go(i - 1)} aria-disabled={!i} aria-label="Previous screen"><Icon name="left" /></button>
              <button type="button" className={arrow} onClick={() => go(i + 1)} aria-disabled={i === screens.length - 1} aria-label="Next screen"><Icon name="right" /></button>
            </div>
          </div>
          <ol ref={strip} className="hidden gap-2 overflow-x-auto px-6 pb-4 [scrollbar-width:thin] sm:flex">
            {screens.map((t, n) => (
              <li key={t.file} className="shrink-0">
                <button type="button" onClick={() => setI(n)} aria-label={t.title} aria-current={n === i || undefined} className={`block h-14 w-[5.6rem] overflow-hidden rounded border-2 ${n === i ? 'border-lamp' : 'border-transparent opacity-65 hover:opacity-100'}`}>
                  <img src={`/shots/${slug}/thumbs/${t.file.replace(/\.\w+$/, '.jpg')}`} alt="" loading="lazy" width={90} height={56} className="h-full w-full object-cover object-top" />
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </dialog>
  )
}
