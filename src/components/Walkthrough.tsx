import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import data from '../data/walkthroughs.json'

type Step = { file: string; title: string; caption: string; w: number; h: number }
const all = data as Record<string, Step[]>

const isPhone = (s: Step) => s.w < 900 && s.h > s.w
// Tall desktop pages show their top in the frame; the enlarged view shows all of it.
const fit = (s: Step) => (!isPhone(s) && s.h / s.w > 0.8 ? 'object-cover object-top' : 'object-contain')

export default function Walkthrough({ slug, name, source }: { slug: string; name: string; source: string }) {
  const steps = all[slug] ?? []
  const [i, setI] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const strip = useRef<HTMLOListElement>(null)
  const phoneSet = steps.length > 0 && steps.every(isPhone)

  useEffect(() => {
    if (!steps.length) return
    const next = steps[i + 1]
    if (next) new Image().src = `/shots/${slug}/${next.file}`
    // Keep the active thumbnail centred in the strip (measured relative to the strip, not the page).
    const el = strip.current
    const thumb = el?.children[i] as HTMLElement | undefined
    if (el && thumb) {
      const left = thumb.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft
      el.scrollTo({ left: left - el.clientWidth / 2 + thumb.clientWidth / 2, behavior: 'smooth' })
    }
  }, [i])

  if (!steps.length) return null
  const s = steps[i]
  const src = (f: string) => `/shots/${slug}/${f}`
  const go = (n: number) => setI(Math.min(steps.length - 1, Math.max(0, n)))
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1) }
  }

  const controls = (
    <div className="flex items-center gap-1">
      <button type="button" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous screen" className="grid h-9 w-9 place-items-center rounded-full border border-rule hover:border-sky hover:text-sky disabled:opacity-35 disabled:hover:border-rule disabled:hover:text-ink">←</button>
      <button type="button" onClick={() => go(i + 1)} disabled={i === steps.length - 1} aria-label="Next screen" className="grid h-9 w-9 place-items-center rounded-full border border-rule hover:border-sky hover:text-sky disabled:opacity-35 disabled:hover:border-rule disabled:hover:text-ink">→</button>
    </div>
  )

  const stage = (
    <button type="button" onClick={() => dialog.current?.showModal()} aria-label={`Enlarge screen ${i + 1}: ${s.title}`}
      className={`block w-full cursor-zoom-in overflow-hidden rounded-2xl border border-rule bg-raised shadow-[0_30px_80px_-30px_rgb(var(--accent)/0.45)] ${phoneSet ? 'mx-auto max-w-[15rem] sm:mx-0' : 'aspect-[16/10]'}`}>
      <img key={s.file} src={src(s.file)} alt={`${s.title}: ${s.caption}`} width={s.w} height={s.h} loading="lazy" decoding="async"
        className={`wt-fade h-full w-full ${phoneSet ? '' : fit(s)}`} />
    </button>
  )

  return (
    <div className="mt-6" role="group" aria-label={`${name} walkthrough`} onKeyDown={keys}>
      <div className="mb-2 flex items-center justify-between gap-4">
        <p className="meta">
          Walkthrough · <span aria-live="polite">{i + 1} / {steps.length}</span>
          <span className="hidden sm:inline"> · {source}</span>
        </p>
        {controls}
      </div>

      {phoneSet ? (
        <div className="grid gap-6 sm:grid-cols-[15rem_1fr]">
          {stage}
          <ol className="min-w-0">
            {steps.map((t, n) => (
              <li key={t.file}>
                <button type="button" onClick={() => setI(n)} aria-current={n === i ? 'step' : undefined}
                  className={`flex w-full gap-3 border-l-2 py-1.5 pl-3 text-left text-[0.9375rem] transition-colors ${n === i ? 'border-accent text-ink' : 'border-rule text-muted hover:text-ink'}`}>
                  <span className="meta w-5 shrink-0 pt-px">{n + 1}</span>
                  {t.title}
                </button>
                {n === i && <p className="border-l-2 border-accent pb-3 pl-11 pr-2 text-[0.9375rem] leading-relaxed">{t.caption}</p>}
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <>
          {stage}
          <p className="mt-3 max-w-[62ch] leading-relaxed" aria-live="polite">
            <span className="font-medium">{s.title}.</span> {s.caption}
          </p>
          <ol ref={strip} className="mt-3 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
            {steps.map((t, n) => (
              <li key={t.file} className="shrink-0">
                <button type="button" onClick={() => setI(n)} aria-label={`Screen ${n + 1}: ${t.title}`} aria-current={n === i ? 'step' : undefined}
                  className={`block w-24 overflow-hidden rounded-lg border-2 transition-opacity ${n === i ? 'border-accent' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                  <img src={src(`thumbs/${t.file.replace(/\.\w+$/, '.jpg')}`)} alt="" loading="lazy" width={96} height={60} className="h-[3.75rem] w-full bg-raised object-cover object-top" />
                </button>
              </li>
            ))}
          </ol>
        </>
      )}

      <dialog ref={dialog} onKeyDown={keys} aria-labelledby={`${slug}-wt-title`}
        className="viewer m-auto h-[min(94vh,60rem)] w-[min(96vw,92rem)] rounded-2xl border border-rule bg-raised p-0 text-ink">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-rule px-4 py-2.5">
            <p id={`${slug}-wt-title`} className="min-w-0 truncate">
              <span className="meta mr-2">{name} · {i + 1} / {steps.length}</span>
              <span className="font-medium">{s.title}</span>
            </p>
            <div className="flex shrink-0 items-center gap-3">
              {controls}
              <button type="button" onClick={() => dialog.current?.close()} className="link text-sm">Close</button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-auto bg-paper p-4">
            <img key={s.file} src={src(s.file)} alt={`${s.title}: ${s.caption}`} width={s.w} height={s.h}
              className={`wt-fade mx-auto h-auto rounded-xl border border-rule ${isPhone(s) ? 'max-h-full w-auto' : 'w-full max-w-[1440px]'}`} />
          </div>
          <p className="border-t border-rule px-4 py-3 text-[0.9375rem]">{s.caption}</p>
        </div>
      </dialog>
    </div>
  )
}
