import { lazy, Suspense } from 'react'
import { MotionConfig } from 'framer-motion'
import Nav from './components/Nav'
import Hero from './components/Hero'
import { Credentials, Experience, GitHubActivity, Skills, Statement, Work } from './components/Sections'
import Contact from './components/Contact'
import About from './components/About'
import { CV, GITHUB } from './data/content'
import { reducedMotion, scrollToId, SmoothScroll } from './lib/motion'

const Backdrop = lazy(() => import('./components/Backdrop'))

export default function App() {
  return (
    <MotionConfig reducedMotion={reducedMotion() ? 'always' : 'never'}>
      <a href="#work" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[70] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-white">Skip to work</a>
      {/* Fixed layers live outside the smoother's transformed content. */}
      <Suspense fallback={null}><Backdrop /></Suspense>
      <div className="grain" aria-hidden="true" />
      <Nav />
      <SmoothScroll>
        <main>
          <Hero />
          <About />
          <Statement />
          <Work />
          <Experience />
          <GitHubActivity />
          <Skills />
          <Credentials />
          <Contact />
        </main>
        <footer className="page border-t border-rule py-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <p className="font-display text-[clamp(2rem,6vw,4.5rem)] font-extrabold uppercase leading-none tracking-[-0.03em]">
              CJ<span className="text-accent">.</span>Walet
            </p>
            <p className="meta flex gap-5">
              <a className="link" href={CV} download>CV</a>
              <a className="link" href={`https://github.com/${GITHUB}`} target="_blank" rel="noreferrer">GitHub</a>
              <a className="link" href="#top" onClick={e => { e.preventDefault(); scrollToId('top') }}>Back to top ↑</a>
            </p>
          </div>
          <p className="meta mt-6">© 2026 Charles James Walet · Quezon City, Philippines</p>
        </footer>
      </SmoothScroll>
    </MotionConfig>
  )
}
