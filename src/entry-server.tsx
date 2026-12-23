import { renderToString } from 'react-dom/server'
import { head } from './head'
import CasePage from './pages/Case'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import WorkList from './pages/WorkList'
import { paths, route } from './routes'

export { paths }
export function render(path: string) {
  const { page, slug } = route(path)
  return { page, head: head(path), html: renderToString(page === 'home' ? <Home /> : page === 'list' ? <WorkList /> : page === 'case' ? <CasePage slug={slug!} /> : <NotFound />) }
}
