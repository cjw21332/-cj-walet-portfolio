import { useEffect, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { gsap, reducedMotion, scrollToId, setMotion } from '../lib/motion'

export const SECTIONS = [
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Experience' },
  { id: 'activity', label: 'GitHub' },
  { id: 'skills', label: 'Skills' },
  { id: 'credentials', label: 'Credentials' },
  { id: 'contact', label: 'Contact' },
]

function useActiveSection() {
  const [active, setActive] = useState<string | null>(null)
  // Measured on GSAP's ticker: ScrollSmoother moves content after the native scroll event, and pins add spacers.
  useEffect(() => {
    let last: string | null | undefined
    const measure = () => {
      const mid = innerHeight * 0.5
      let current: string | null = null
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top <= mid) current = s.id
      }
      if (current !== last) { last = current; setActive(current) }
    }
    measure()
    gsap.ticker.add(measure)
    return () => gsap.ticker.remove(measure)
  }, [])
  return active
}

function useScrolled() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return scrolled
}

function useTheme() {
  const [light, setLight] = useState(() => document.documentElement.classList.contains('light'))
  const toggle = () => {
    const apply = () => {
      document.documentElement.classList.toggle('light', !light)
      localStorage.setItem('theme', light ? 'dark' : 'light')
      setLight(!light)
    }
    const still = reducedMotion()
    'startViewTransition' in document && !still ? document.startViewTransition(apply) : apply()
  }
  return { light, toggle }
}

const go = (id: string) => (e: MouseEvent) => { e.preventDefault(); scrollToId(id); history.replaceState(null, '', `#${id}`) }

export default function Nav() {
  const active = useActiveSection()
  const scrolled = useScrolled()
  const { light, toggle } = useTheme()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', close)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', close); document.body.style.overflow = '' }
  }, [open])

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 ${scrolled || open ? 'border-b border-rule bg-paper/75 backdrop-blur-md' : 'border-b border-transparent'}`}>
        <nav aria-label="Main" className="page flex h-16 items-center justify-between gap-4">
          <a href="#top" onClick={go('top')} className="font-display text-[1.05rem] font-extrabold uppercase tracking-tight">
            CJ<span className="text-accent">.</span>Walet
          </a>
          <ul className="hidden items-center gap-1 md:flex">
            {SECTIONS.map(s => (
              <li key={s.id} className="relative">
                <a href={`#${s.id}`} onClick={go(s.id)} aria-current={active === s.id ? 'location' : undefined}
                  className={`relative z-10 block rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${active === s.id ? 'text-white' : 'text-muted hover:text-ink'}`}>
                  {s.label}
                </a>
                {active === s.id && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-accent" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-1">
            {/* Motion is on by default; this lets a visitor turn it off (remembered across visits). */}
            <button type="button" onClick={() => setMotion(reducedMotion())} aria-pressed={!reducedMotion()}
              title={reducedMotion() ? 'Turn animations on' : 'Turn animations off'}
              className="flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted transition-colors hover:bg-raised hover:text-sky">
              <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${reducedMotion() ? 'bg-muted/60' : 'bg-sky'}`} />
              <span className="hidden xl:inline">Motion {reducedMotion() ? 'off' : 'on'}</span>
              <span className="sr-only xl:hidden">Motion {reducedMotion() ? 'off' : 'on'}</span>
            </button>
            <button type="button" onClick={toggle} className="grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-sky" aria-label={light ? 'Switch to dark theme' : 'Switch to light theme'}>
              {light ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" /></svg>
              )}
            </button>
            <button type="button" className="h-10 rounded-full px-4 text-sm font-semibold md:hidden" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(o => !o)}>
              {open ? 'Close' : 'Menu'}
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div id="mobile-nav" className="fixed inset-0 z-40 bg-paper/95 pt-24 backdrop-blur-lg md:hidden"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <ul className="page space-y-1">
              {SECTIONS.map((s, i) => (
                <motion.li key={s.id} initial={{ y: 28, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.04 * i, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
                  <a href={`#${s.id}`} onClick={e => { setOpen(false); go(s.id)(e) }}
                    className={`block py-2 font-display text-[2.4rem] font-extrabold uppercase leading-none ${active === s.id ? 'text-sky' : 'text-ink'}`}>
                    {s.label}
                  </a>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Section rail: where you are in the page, and a shortcut to every chapter. */}
      <nav aria-label="Sections" className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 lg:block">
        <ul className="flex flex-col items-end gap-3">
          {SECTIONS.map(s => (
            <li key={s.id}>
              <a href={`#${s.id}`} onClick={go(s.id)} aria-label={s.label} aria-current={active === s.id ? 'location' : undefined}
                className="group flex items-center gap-3">
                <span className="pointer-events-none translate-x-2 font-mono text-[0.7rem] uppercase text-sky opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">{s.label}</span>
                <span className={`block rounded-full transition-all duration-300 ${active === s.id ? 'h-6 w-1.5 bg-accent' : 'h-1.5 w-1.5 bg-muted/60 group-hover:bg-sky'}`} />
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}
