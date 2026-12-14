import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

export const SECTIONS = [
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Experience' },
  { id: 'activity', label: 'GitHub' },
  { id: 'skills', label: 'Skills' },
  { id: 'credentials', label: 'Credentials' },
  { id: 'contact', label: 'Contact' },
]

function useActiveSection() {
  const [active, setActive] = useState<string | null>(null)
  useEffect(() => {
    const obs = new IntersectionObserver(
      entries => entries.forEach(e => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-40% 0px -55% 0px' },
    )
    SECTIONS.forEach(s => { const el = document.getElementById(s.id); if (el) obs.observe(el) })
    const top = () => window.scrollY < 200 && setActive(null)
    window.addEventListener('scroll', top, { passive: true })
    return () => { obs.disconnect(); window.removeEventListener('scroll', top) }
  }, [])
  return active
}

function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const toggle = () => {
    const apply = () => {
      document.documentElement.classList.toggle('dark', !dark)
      localStorage.setItem('theme', dark ? 'light' : 'dark')
      setDark(!dark)
    }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    'startViewTransition' in document && !still ? document.startViewTransition(apply) : apply()
  }
  return { dark, toggle }
}

export default function Nav() {
  const active = useActiveSection()
  const { dark, toggle } = useTheme()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open])

  return (
    <div className="fixed inset-x-0 top-0 z-40 border-b border-rule bg-paper">
      <nav aria-label="Main" className="page flex h-14 items-center justify-between gap-4">
        <a href="#top" className="font-mono text-sm font-medium">cj walet</a>
        <ul className="hidden items-center gap-1 md:flex">
          {SECTIONS.map(s => (
            <li key={s.id} className="relative">
              <a href={`#${s.id}`} aria-current={active === s.id ? 'location' : undefined}
                className={`block px-3 py-2 text-sm transition-colors ${active === s.id ? 'text-ink' : 'text-muted hover:text-ink'}`}>
                {s.label}
              </a>
              {active === s.id && <motion.span layoutId="nav-mark" className="absolute inset-x-3 -bottom-[9px] h-[2px] bg-accent" transition={{ type: 'tween', duration: 0.2 }} />}
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1">
          <button type="button" onClick={toggle} className="grid h-9 w-9 place-items-center rounded-[3px] text-muted hover:text-ink" aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>
            {dark ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" /></svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg>
            )}
          </button>
          <button type="button" className="h-9 px-2 text-sm md:hidden" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(o => !o)}>
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.ul id="mobile-nav" className="page border-t border-rule pb-3 md:hidden"
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
            {SECTIONS.map(s => (
              <li key={s.id}>
                <a href={`#${s.id}`} onClick={() => setOpen(false)} className={`block py-3 text-base ${active === s.id ? 'text-ink' : 'text-muted'}`}>{s.label}</a>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
