import { projects } from './data/content'

export type Route = { page: 'home' | 'list' | 'case' | 'missing'; slug?: string }
export const paths = ['/', '/work/', ...projects.map(p => `/work/${p.slug}/`), '/404.html']
export function route(path: string): Route {
  const at = path.replace(/index\.html$/, '').replace(/\/?$/, '/')
  if (at === '/') return { page: 'home' }
  if (at === '/work/') return { page: 'list' }
  const slug = /^\/work\/([\w-]+)\/$/.exec(at)?.[1]
  return slug && projects.some(p => p.slug === slug) ? { page: 'case', slug } : { page: 'missing' }
}
