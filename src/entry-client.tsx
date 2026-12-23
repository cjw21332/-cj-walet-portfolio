import type { ComponentType } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import { route } from './routes'

const pages = { home: () => import('./pages/Home'), list: () => import('./pages/WorkList'), case: () => import('./pages/Case'), missing: () => import('./pages/NotFound') }
const { page, slug } = route(location.pathname), root = document.getElementById('root')!
pages[page]().then(m => {
  const Page = m.default as ComponentType<{ slug: string }>, view = <Page slug={slug ?? ''} />
  if (root.firstElementChild) hydrateRoot(root, view)
  else createRoot(root).render(view) // dev server: nothing is prerendered
})
