import { MotionConfig } from 'framer-motion'
import Nav from './components/Nav'
import Hero from './components/Hero'
import { Credentials, Experience, GitHubActivity, Skills, Work } from './components/Sections'
import Contact from './components/Contact'
import { CV, GITHUB } from './data/content'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <a href="#work" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:bg-paper focus:px-3 focus:py-2">Skip to work</a>
      <Nav />
      <main>
        <Hero />
        <Work />
        <Experience />
        <GitHubActivity />
        <Skills />
        <Credentials />
        <Contact />
      </main>
      <footer className="page flex flex-wrap justify-between gap-4 border-t border-rule py-8">
        <p className="meta">© 2026 Charles James Walet</p>
        <p className="meta flex gap-5">
          <a className="link" href={CV} download>CV</a>
          <a className="link" href={`https://github.com/${GITHUB}`} target="_blank" rel="noreferrer">GitHub</a>
          <a className="link" href="#top">Back to top</a>
        </p>
      </footer>
    </MotionConfig>
  )
}
